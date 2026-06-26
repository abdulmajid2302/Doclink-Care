import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreVertical } from "lucide-react";

const AdminActionMenu = ({ open, onToggle, children, label = "Actions" }) => {
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const [position, setPosition] = useState(null);

  useEffect(() => {
    if (!open || !buttonRef.current) return;

    const updatePlacement = () => {
      const rect = buttonRef.current.getBoundingClientRect();
      const menuWidth = 224;
      const menuHeight = 284;
      const gap = 10;
      const padding = 12;

      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < menuHeight && rect.top > spaceBelow;

      const top = openUp
        ? Math.max(padding, rect.top - gap - menuHeight)
        : Math.min(window.innerHeight - menuHeight - padding, rect.bottom + gap);

      const left = Math.min(window.innerWidth - menuWidth - padding, Math.max(padding, rect.right - menuWidth));

      setPosition({
        top,
        left,
        placement: openUp ? "up" : "down"
      });
    };

    updatePlacement();
    window.addEventListener("resize", updatePlacement);
    window.addEventListener("scroll", updatePlacement, true);

    return () => {
      window.removeEventListener("resize", updatePlacement);
      window.removeEventListener("scroll", updatePlacement, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setPosition(null);
    }
  }, [open]);

  const menu = useMemo(() => {
    if (!open || !position) return null;

    return createPortal(
      <div
        ref={menuRef}
        className="fixed z-[9999] w-56 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.16)] dark:border-slate-700 dark:bg-slate-900"
        style={{ top: `${position.top}px`, left: `${position.left}px` }}
        onClick={(e) => e.stopPropagation()}
        role="menu"
      >
        <div className="border-b border-gray-100 px-4 py-3 dark:border-slate-800">
          <p className="text-[10px] font-black uppercase tracking-[0.22em] text-gray-400">Quick actions</p>
        </div>
        <div className="max-h-72 overflow-y-auto py-2">{children}</div>
      </div>,
      document.body
    );
  }, [children, open, position]);

  return (
    <div className="relative inline-flex justify-end" onClick={(e) => e.stopPropagation()}>
      <button
        ref={buttonRef}
        type="button"
        onClick={onToggle}
        className={`group inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-gray-200 bg-white text-gray-500 shadow-sm transition-all hover:border-[#38b6ff] hover:text-[#38b6ff] hover:shadow-md dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-[#38b6ff] dark:hover:text-[#38b6ff] ${open ? 'border-[#38b6ff] text-[#38b6ff] shadow-md' : ''}`}
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <MoreVertical className="h-5 w-5" />
      </button>

      {menu}
    </div>
  );
};

export default AdminActionMenu;