
import { Moon, Sun } from "lucide-react";
import { motion } from "framer-motion";
import { useTheme } from "../../context/useTheme";

export default function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark mode"
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggleTheme}
      className="relative flex h-9 w-[70px] shrink-0 items-center justify-between rounded-full border border-[var(--app-border)] bg-[var(--app-muted)] px-2"
    >

      <motion.span
        initial={false}
        animate={{ x: isDark ? 34 : 0 }}
        transition={{
          type: "spring",
          stiffness: 400,
          damping: 30,
        }}
        className="absolute left-[3px] top-[3px] h-7 w-7 rounded-full bg-[var(--app-surface)] shadow-sm"
      />

      <Sun
        size={16}
        className={`relative z-10 ${
          !isDark
            ? "text-amber-500"
            : "text-slate-400"
        }`}
      />

      <Moon
        size={16}
        className={`relative z-10 ${
          isDark
            ? "text-indigo-300"
            : "text-slate-400"
        }`}
      />

    </button>
  );
}
