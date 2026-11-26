"use client";

import React from "react";
import dynamic from "next/dynamic";
import "react-quill/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill"), {
  ssr: false,
  loading: () => <div className="h-[260px] animate-pulse rounded-xl border border-input bg-muted/40" />,
});

const MODULES = {
  toolbar: [
    [{ header: [2, 3, false] }],
    ["bold", "italic", "underline", "strike"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["blockquote", "link"],
    ["clean"],
  ],
};
const FORMATS = ["header", "bold", "italic", "underline", "strike", "list", "bullet", "blockquote", "link"];

/** Quill rich-text editor styled to match the dashboard (see .rte rules in globals.css). */
export default function RichTextEditor({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`rte ${className ?? ""}`}>
      <ReactQuill theme="snow" value={value} onChange={onChange} modules={MODULES} formats={FORMATS} placeholder={placeholder} />
    </div>
  );
}
