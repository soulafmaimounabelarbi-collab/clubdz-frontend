import { InputHTMLAttributes } from "react";
import clsx from "clsx";

type InputProps = InputHTMLAttributes<HTMLInputElement>;

export default function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={clsx(
        "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-purple-500",
        className
      )}
      {...props}
    />
  );
}