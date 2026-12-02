import { cn } from "@/lib/utils";
import { IconMenu2, IconX } from "@tabler/icons-react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import React, { useState,useEffect,useRef,useId,useContext,createContext } from "react";
const MobileMenuId=createContext<string|undefined>(undefined);

interface NavbarProps {
  children: React.ReactNode;
  className?: string;
}

interface NavBodyProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

export interface NavItem {
  name: string;
  link: string;
  active?: boolean;
  icon?: React.ReactNode;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

interface NavItemsProps {
  items: NavItem[];
  className?: string;
  onItemClick?: () => void;
}

interface MobileNavProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface MobileNavHeaderProps {
  children: React.ReactNode;
  className?: string;
}

interface MobileNavMenuProps {
  children: React.ReactNode;
  className?: string;
  isOpen: boolean;
  onClose: () => void;
}

// Fica fixo no topo e encolhe em uma pílula quando a página rola.
export const Navbar = ({ children, className }: NavbarProps) => {
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState<boolean>(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setVisible(latest > 80);
  });

  return (
    <motion.div
      className={cn("sticky inset-x-0 top-0 z-40 w-full", className)}
    >
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(
              child as React.ReactElement<{ visible?: boolean }>,
              { visible },
            )
          : child,
      )}
    </motion.div>
  );
};

export const NavBody = ({ children, className, visible }: NavBodyProps) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(14px)" : "none",
        width: visible ? "min(960px, 92%)" : "100%",
        y: visible ? 10 : 0,
      }}
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 200, damping: 50 }}
      className={cn(
        "relative z-[60] mx-auto hidden w-full flex-row items-center justify-between self-start rounded-full px-5 py-2 lg:flex",
        visible
          ? "bg-[#14171b]/85 shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_16px_48px_rgba(0,0,0,0.35)]"
          : "bg-[#14171b] rounded-none border-b border-white/10",
        className,
      )}
    >
      {children}
    </motion.div>
  );
};

export const NavItems = ({ items, className, onItemClick }: NavItemsProps) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const reduce=useReducedMotion();

  return (
    <div
      onMouseLeave={() => setHovered(null)}
      className={cn(
        "hidden flex-1 flex-row items-center justify-center gap-1 text-sm font-medium lg:flex",
        className,
      )}
    >
      {items.map((item, idx) => (
        <a
          onMouseEnter={() => setHovered(idx)}
          onFocus={() => setHovered(idx)}
          onBlur={() => setHovered(null)}
          onClick={(e) => {
            item.onClick?.(e);
            onItemClick?.();
          }}
          className={cn(
            "relative flex items-center gap-2 rounded-full px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring",
            item.active ? "text-white" : "text-neutral-300 hover:text-white",
          )}
          key={`link-${item.link}`}
          href={item.link}
          aria-current={item.active ? "page" : undefined}
        >
          {hovered === idx && !item.active && (
            <motion.span
              layoutId={reduce?undefined:"navbar-hovered"}
              className="absolute inset-0 h-full w-full rounded-full bg-white/10"
              aria-hidden="true"
            />
          )}
          {item.active && (
            <motion.span
              layoutId={reduce?undefined:"navbar-active"}
              className="absolute inset-0 h-full w-full rounded-full bg-white/15"
              aria-hidden="true"
            />
          )}
          {item.icon && <span className="relative z-20" aria-hidden="true">{item.icon}</span>}
          <span className="relative z-20">{item.name}</span>
        </a>
      ))}
    </div>
  );
};

export const MobileNav = ({ children, className, visible }: MobileNavProps) => {
  const reduce=useReducedMotion(),id=useId();
  return (
    <MobileMenuId.Provider value={id}>
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(14px)" : "none",
        width: visible ? "92%" : "100%",
        y: visible ? 8 : 0,
      }}
      transition={reduce?{duration:0}:{ type: "spring", stiffness: 200, damping: 50 }}
      className={cn(
        "relative z-50 mx-auto flex w-full flex-col items-center justify-between px-4 py-2 lg:hidden",
        visible
          ? "rounded-2xl bg-[#14171b]/90 shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
          : "bg-[#14171b] border-b border-white/10",
        className,
      )}
    >
      {children}
    </motion.div>
    </MobileMenuId.Provider>
  );
};

export const MobileNavHeader = ({
  children,
  className,
}: MobileNavHeaderProps) => {
  return (
    <div
      className={cn(
        "flex w-full flex-row items-center justify-between gap-3",
        className,
      )}
    >
      {children}
    </div>
  );
};

export const MobileNavMenu = ({
  children,
  className,
  isOpen,
  onClose,
}: MobileNavMenuProps) => {
  const ref=useRef<HTMLDivElement>(null),id=useContext(MobileMenuId),reduce=useReducedMotion();
  useEffect(()=>{
    if(!isOpen)return;
    const trigger=()=>ref.current?.parentElement?.querySelector<HTMLButtonElement>('[data-mobile-nav-toggle]');
    const outside=(e:Event)=>{if(!ref.current?.contains(e.target as Node)&&!trigger()?.contains(e.target as Node))onClose()};
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('dialog[open]')){e.preventDefault();onClose();trigger()?.focus()}};
    document.addEventListener('pointerdown',outside);document.addEventListener('focusin',outside);document.addEventListener('keydown',key);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside);document.removeEventListener('keydown',key)};
  },[isOpen,onClose]);
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={ref}
          id={id}
          initial={reduce?false:{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce?{opacity:1}:{ opacity: 0, y: -8 }}
          transition={reduce?{duration:0}:undefined}
          className={cn(
            "absolute inset-x-0 top-full z-50 mt-2 flex w-full flex-col items-stretch gap-1 rounded-2xl border border-white/10 bg-[#171a20] px-3 py-3 shadow-[0_16px_48px_rgba(0,0,0,0.45)]",
            className,
          )}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const MobileNavToggle = ({
  isOpen,
  onClick,
}: {
  isOpen: boolean;
  onClick: () => void;
}) => {
  const id=useContext(MobileMenuId);
  return (
    <button
      type="button"
      data-mobile-nav-toggle=""
      onClick={onClick}
      aria-expanded={isOpen}
      aria-controls={isOpen?id:undefined}
      aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
      className="flex size-11 items-center justify-center rounded-full text-white outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring"
    >
      {isOpen ? <IconX size={22} aria-hidden="true" /> : <IconMenu2 size={22} aria-hidden="true" />}
    </button>
  );
};

export const NavbarLogo = ({
  href = "/",
  onClick,
  children,
}: {
  href?: string;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  children: React.ReactNode;
}) => {
  return (
    <a
      href={href}
      onClick={onClick}
      aria-label="Thumbnail Studio, início"
      className="relative z-20 mr-4 flex items-center gap-2 px-2 py-1 text-sm font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
    >
      {children}
    </a>
  );
};
