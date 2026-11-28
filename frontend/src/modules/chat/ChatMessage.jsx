import { useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Mail } from "lucide-react";
import { useMessageContext } from "stream-chat-react";
import { ChatContactContext } from "./ChatContactContext";

const formatTime = (value) => {
  if (!value) return "";

  // Stream may return timestamps in nanoseconds.
  const timestamp = typeof value === "number" && value > 1e15 ? value / 1e6 : value;
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const ChatMessage = ({ message: messageProp }) => {
  const { message: contextMessage, isMyMessage } = useMessageContext();
  const { enabled, onContact } = useContext(ChatContactContext);

  const message = messageProp ?? contextMessage;
  const ownMessage = typeof isMyMessage === "function" ? isMyMessage(message) : false;

  const senderName = message?.user?.name || "Unknown user";
  const senderEmail = message?.user?.custom?.email || message?.user?.email || "";

  const [menu, setMenu] = useState(null);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef(null);

  const canContact = enabled && !ownMessage && Boolean(senderEmail || onContact);

  useEffect(() => {
    if (!menu) return;

    const handleOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenu(null);
    };

    const handleEscape = (event) => {
      if (event.key !== "Escape") return;
      // Keep the parent chat modal from closing along with the menu.
      event.stopPropagation();
      setMenu(null);
    };

    const handleDismiss = () => setMenu(null);

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handleDismiss);
    window.addEventListener("scroll", handleDismiss, true);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handleDismiss);
      window.removeEventListener("scroll", handleDismiss, true);
    };
  }, [menu]);

  const handleContextMenu = (event) => {
    if (!canContact) return;
    event.preventDefault();
    setCopied(false);
    setMenu({ x: event.clientX, y: event.clientY });
  };

  const handleContact = () => {
    setMenu(null);

    if (onContact) {
      onContact({ name: senderName, email: senderEmail, message });
      return;
    }

    window.location.href = `mailto:${encodeURIComponent(senderEmail)}`;
  };

  const handleCopyEmail = async () => {
    if (!senderEmail) return;

    try {
      await navigator.clipboard.writeText(senderEmail);
      setCopied(true);
      return;
    } catch {
      // Clipboard API can be blocked (permissions, insecure context).
    }

    let copiedOk;

    try {
      const field = document.createElement("textarea");
      field.value = senderEmail;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      copiedOk = document.execCommand("copy");
      document.body.removeChild(field);
    } catch {
      copiedOk = false;
    }

    setCopied(copiedOk);
  };

  // Runs before paint, so the menu never flashes off-screen.
  const positionMenu = (node) => {
    menuRef.current = node;
    if (!node) return;

    const margin = 10;
    const { width, height } = node.getBoundingClientRect();
    const left = Math.max(margin, Math.min(menu.x - 8, window.innerWidth - width - margin));
    const top = Math.max(margin, Math.min(menu.y - 8, window.innerHeight - height - margin));

    node.style.left = `${left}px`;
    node.style.top = `${top}px`;
  };

  return (
    <div
      className={`pc-message ${ownMessage ? "pc-message-own" : "pc-message-other"}`}
      onContextMenu={handleContextMenu}
      title={canContact ? `Right-click to contact ${senderName}` : undefined}
    >
      <span className="pc-message-sender">
        {senderName}
        {ownMessage && " (You)"}
      </span>

      <div className="pc-message-text">{message?.text}</div>

      {message?.attachments?.map((attachment, index) => {
        const url =
          attachment.image_url || attachment.asset_url || attachment.og_scrape_url;

        if (!url) return null;

        if (attachment.type === "image") {
          return (
            <img
              key={index}
              src={url}
              alt="Chat attachment"
              className="pc-message-image"
            />
          );
        }

        return (
          <a key={index} href={url} target="_blank" rel="noreferrer">
            {attachment.title || attachment.name || "View attachment"}
          </a>
        );
      })}

      <span className="pc-message-time">{formatTime(message?.created_at)}</span>

      {menu &&
        createPortal(
          <div
            ref={positionMenu}
            className="pc-menu"
            role="menu"
            aria-label={`Message options for ${senderName}`}
            style={{ left: menu.x, top: menu.y }}
            onContextMenu={(event) => event.preventDefault()}
          >
            <p className="pc-menu-caption">Message options</p>

            <button
              type="button"
              role="menuitem"
              className="pc-menu-item"
              onClick={handleContact}
            >
              <span className="pc-menu-icon">
                <Mail size={14} />
              </span>
              <span className="pc-menu-copy">
                <span className="pc-menu-label">
                  {senderEmail ? `Email ${senderName}` : `Contact ${senderName}`}
                </span>
                <span className="pc-menu-meta">
                  {senderEmail || "Open your mail client"}
                </span>
              </span>
            </button>

            {senderEmail && (
              <button
                type="button"
                role="menuitem"
                className="pc-menu-item"
                onClick={handleCopyEmail}
              >
                <span className="pc-menu-icon">
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </span>
                <span className="pc-menu-copy">
                  <span className="pc-menu-label">
                    {copied ? "Email copied" : "Copy email address"}
                  </span>
                  <span className="pc-menu-meta">Paste it anywhere</span>
                </span>
              </button>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};

export default ChatMessage;
