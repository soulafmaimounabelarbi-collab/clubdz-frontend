"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon, Video, X, CheckCircle2, Loader2, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createPost } from "./actions";

const MAX_IMAGE_MB = 5;
const MAX_VIDEO_MB = 50;
const MAX_VIDEO_SECONDS = 120;

export default function PostComposer({
  initials,
  clubId,
}: {
  initials: string;
  clubId: string | null;
}) {
  const router = useRouter();
  const supabase = useRef(createClient()).current;
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string>("");
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null);
  const [uploading, setUploading] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  function clearMedia() {
    setMediaFile(null);
    setMediaPreview("");
    setMediaType(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (videoInputRef.current) videoInputRef.current.value = "";
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setError(`Image must be under ${MAX_IMAGE_MB} MB.`);
      return;
    }
    clearMedia();
    setMediaFile(file);
    setMediaType("image");
    setMediaPreview(URL.createObjectURL(file));
    setError("");
  }

  function handleVideoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError("Please select a video file.");
      return;
    }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setError(`Video must be under ${MAX_VIDEO_MB} MB.`);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const tempVideo = document.createElement("video");
    tempVideo.preload = "metadata";
    tempVideo.src = objectUrl;
    tempVideo.onloadedmetadata = () => {
      if (tempVideo.duration > MAX_VIDEO_SECONDS) {
        URL.revokeObjectURL(objectUrl);
        setError(`Video must be under ${MAX_VIDEO_SECONDS} seconds.`);
        if (videoInputRef.current) videoInputRef.current.value = "";
        return;
      }
      clearMedia();
      setMediaFile(file);
      setMediaType("video");
      setMediaPreview(objectUrl);
      setError("");
    };
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess(false);

    const formData = new FormData(e.currentTarget);
    const capturedFile = mediaFile;
    const capturedType = mediaType;

    startTransition(async () => {
      setUploading(!!capturedFile);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError("You must be logged in to post.");
        setUploading(false);
        return;
      }

      if (capturedFile && capturedType) {
        const ext = capturedFile.name.split(".").pop() ?? (capturedType === "image" ? "jpg" : "mp4");
        const path = `${user.id}/${capturedType}_${Date.now()}.${ext}`;

        const { error: uploadErr } = await supabase.storage
          .from("post-media")
          .upload(path, capturedFile, { upsert: true });

        setUploading(false);

        if (uploadErr) {
          setError(`Upload failed: ${uploadErr.message}`);
          return;
        }

        const { data: urlData } = supabase.storage.from("post-media").getPublicUrl(path);
        formData.set("media_url", urlData.publicUrl);
        formData.set("media_type", capturedType);
      }

      const result = await createPost(formData);
      if (result?.error) {
        setError(result.error);
      } else {
        setSuccess(true);
        clearMedia();
        formRef.current?.reset();
        router.refresh();
        setTimeout(() => setSuccess(false), 3000);
      }
    });
  }

  const isLoading = isPending || uploading;

  return (
    <div className="card-ui p-5">
      {!clubId ? (
        <div className="flex items-center gap-3 rounded-2xl bg-[var(--muted)] px-4 py-3 text-sm text-[var(--muted-foreground)]">
          <span className="text-2xl">🏛️</span>
          <p>
            Only approved club members can post.{" "}
            <a href="/clubs" className="font-semibold text-violet-600 hover:underline">
              Join a club
            </a>{" "}
            or{" "}
            <a href="/dashboard/info" className="font-semibold text-violet-600 hover:underline">
              create one
            </a>
            .
          </p>
        </div>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit}>
          {/* Hidden inputs */}
          <input type="hidden" name="club_id" value={clubId} />
          <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
          <input ref={videoInputRef} type="file" accept="video/*" className="hidden" onChange={handleVideoSelect} />

          <div className="flex items-start gap-3">
            {/* Avatar */}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-blue-500 text-sm font-bold text-white">
              {initials}
            </div>

            <div className="flex-1 space-y-3">
              {/* Textarea */}
              <textarea
                name="content"
                placeholder="Share something with the community… 📢"
                rows={3}
                required
                className="w-full resize-none rounded-2xl border border-[var(--border)] bg-[var(--muted)] px-4 py-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:border-violet-500 focus:outline-none transition"
              />

              {/* Media preview */}
              {mediaPreview && mediaType === "image" && (
                <div className="relative inline-block">
                  <img src={mediaPreview} alt="Preview" className="max-h-44 rounded-2xl object-cover" />
                  <button
                    type="button"
                    onClick={clearMedia}
                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow hover:bg-red-600"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}
              {mediaPreview && mediaType === "video" && (
                <div className="relative">
                  <video src={mediaPreview} controls className="max-h-44 w-full rounded-2xl bg-black" />
                  <button
                    type="button"
                    onClick={clearMedia}
                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow hover:bg-red-600"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}

              {/* Status messages */}
              {error && (
                <p className="flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950/30">
                  ⚠️ {error}
                </p>
              )}
              {success && (
                <p className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-600 dark:bg-emerald-950/30">
                  <CheckCircle2 size={13} /> Post published!
                </p>
              )}

              {/* Toolbar */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={isLoading}
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-[var(--muted-foreground)] transition hover:bg-blue-500/10 hover:text-blue-600 disabled:opacity-50"
                    title="Attach photo"
                  >
                    <ImageIcon size={14} />
                    <span className="hidden sm:inline">Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    disabled={isLoading}
                    className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-[var(--muted-foreground)] transition hover:bg-rose-500/10 hover:text-rose-600 disabled:opacity-50"
                    title="Attach video"
                  >
                    <Video size={14} />
                    <span className="hidden sm:inline">Video</span>
                  </button>
                  {uploading && (
                    <span className="flex items-center gap-1 text-xs text-violet-500">
                      <Loader2 size={12} className="animate-spin" />
                      Uploading…
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
                >
                  {isLoading ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Send size={14} />
                  )}
                  {isLoading ? "Posting…" : "Post"}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
