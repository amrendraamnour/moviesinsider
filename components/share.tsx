"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Facebook,
  Link2,
  Linkedin,
  MessageCircle,
  Twitter,
} from "lucide-react";

interface ShareButtonsProps {
  url?: string;
  title?: string;
  description?: string;
  imageUrl?: string;
  customMessage?: string;
}

const ShareButtons: React.FC<ShareButtonsProps> = ({
  url,
  title,
  imageUrl,
  customMessage,
}) => {
  const [currentUrl, setCurrentUrl] = useState(url || "");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!url && typeof window !== "undefined") {
      setCurrentUrl(window.location.href);
    } else if (url) {
      setCurrentUrl(url);
    }
  }, [url]);

  const encodedUrl = encodeURIComponent(currentUrl);
  const encodedTitle = encodeURIComponent(title || "");
  const encodedCustomMessage = encodeURIComponent(customMessage || "");
  const encodedImage = encodeURIComponent(imageUrl || "");

  const twitterText = encodedCustomMessage
    ? `${encodedCustomMessage}%20${encodedTitle}`
    : encodedTitle;
  const twitter = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${twitterText}${encodedImage ? `&image=${encodedImage}` : ""}`;
  const facebook = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
  const linkedin = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
  const whatsappText = encodedCustomMessage
    ? `${encodedCustomMessage}%20${encodedUrl}`
    : `${encodedTitle}%20${encodedUrl}`;
  const whatsapp = `https://api.whatsapp.com/send?text=${whatsappText}${encodedImage ? `%20${encodedImage}` : ""}`;

  const open = (link: string) => {
    window.open(link, "_blank", "noopener,noreferrer");
  };

  const handleCopyLink = async () => {
    const linkToCopy =
      currentUrl || (typeof window !== "undefined" ? window.location.href : "");
    if (!linkToCopy) return;

    try {
      await navigator.clipboard.writeText(linkToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = linkToCopy;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const btnClass =
    "inline-flex items-center justify-center h-9 w-9 rounded-full border border-border/70 bg-background/60 text-muted-foreground hover:text-foreground hover:bg-accent hover:border-border transition-colors";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground mr-1">
        Share:
      </span>

      <button
        type="button"
        aria-label="Share on X (Twitter)"
        title="Share on X (Twitter)"
        onClick={() => open(twitter)}
        className={btnClass}
      >
        <Twitter className="h-4 w-4" strokeWidth={1.5} />
      </button>

      <button
        type="button"
        aria-label="Share on Facebook"
        title="Share on Facebook"
        onClick={() => open(facebook)}
        className={btnClass}
      >
        <Facebook className="h-4 w-4" strokeWidth={1.5} />
      </button>

      <button
        type="button"
        aria-label="Share on LinkedIn"
        title="Share on LinkedIn"
        onClick={() => open(linkedin)}
        className={btnClass}
      >
        <Linkedin className="h-4 w-4" strokeWidth={1.5} />
      </button>

      <button
        type="button"
        aria-label="Share via WhatsApp"
        title="Share via WhatsApp"
        onClick={() => open(whatsapp)}
        className={btnClass}
      >
        <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
      </button>

      <button
        type="button"
        aria-label={copied ? "Link copied" : "Copy link"}
        title={copied ? "Link copied!" : "Copy link"}
        onClick={handleCopyLink}
        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium transition-colors ${
          copied
            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            : "border-border/70 bg-background/60 text-muted-foreground hover:text-foreground hover:bg-accent hover:border-border"
        }`}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Copy link</span>
          </>
        )}
      </button>
    </div>
  );
};

export default ShareButtons;
