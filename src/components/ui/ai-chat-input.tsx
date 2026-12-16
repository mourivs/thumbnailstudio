import * as React from "react";
import { useRef, useState, useEffect, useCallback } from "react";
import { Cpu, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { BorderBeam } from "border-beam";
import { Modal } from './Modal';
import './ai-chat-input.css';

function MaybeBeam({ on, children }: { on?: boolean; children: React.ReactNode }) {
  return on ? <BorderBeam size="md" colorVariant="colorful" duration={5} borderRadius={24}>{children}</BorderBeam> : <>{children}</>;
}

const SPRING_TRANSITION = "max-width 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), height 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)";
const SMOOTH_HEIGHT_TRANSITION = "max-width 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), height 0.15s ease-out";

interface Attachment {
  id: string;
  file: File;
  url: string;
  name: string;
  width?: number;
  height?: number;
}

function MorphingText({ text }: { text: string }) {
  const [width, setWidth] = useState<number | "auto">("auto");
  const spanRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (spanRef.current) setWidth(spanRef.current.offsetWidth);
  }, [text]);
  return (
    <span
      className="relative inline-flex items-center justify-center overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)]"
      style={{ width }}
    >
      <span ref={spanRef} className="invisible whitespace-nowrap px-1">{text}</span>
      <span key={text} className="absolute inset-0 flex items-center justify-center whitespace-nowrap animate-in fade-in zoom-in-95 duration-300">{text}</span>
    </span>
  );
}

function ArrowUpIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 12V2M7 2L2.5 6.5M7 2L11.5 6.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 2.5V11.5M2.5 7H11.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="9" height="9" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.5 2.5L11.5 11.5M11.5 2.5L2.5 11.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function DynamicBarsIcon({ level, index, total }: { level: string; index: number; total: number }) {
  void level;
  const mid = index >= Math.floor((total - 1) / 2);
  const high = index === total - 1;
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1.5" y="8" width="2.5" height="4.5" rx="1" fill="currentColor" opacity={1} />
      <rect x="5.75" y="5" width="2.5" height="7.5" rx="1" fill="currentColor" className="transition-opacity duration-300" opacity={mid ? 1 : 0.3} />
      <rect x="10" y="2" width="2.5" height="10.5" rx="1" fill="currentColor" className="transition-opacity duration-300" opacity={high ? 1 : 0.3} />
    </svg>
  );
}

function AttachmentThumb({ attachment, index, onRemove, onOpen }: {
  attachment: Attachment;
  index: number;
  onRemove: (id: string) => void;
  onOpen: (attachment: Attachment, rect: DOMRect) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  return (
    <div className="prompt-attachment relative shrink-0">
    <button
      ref={btnRef}
      type="button"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        if (btnRef.current) onOpen(attachment, btnRef.current.getBoundingClientRect());
      }}
      style={{ animationDelay: `${index * 35}ms`, animationFillMode: "backwards" }}
      className={cn(
        "group relative size-12 shrink-0 overflow-hidden rounded-xl border border-border bg-muted outline-none",
        "transition-transform duration-200 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] hover:scale-[1.04] active:scale-[0.96]",
        "animate-in fade-in slide-in-from-top-3 zoom-in-90 duration-400"
      )}
      aria-label={`Ver ${attachment.name}`}
    >
      <img src={attachment.url} alt="" className="size-full object-cover" draggable={false} />
    </button>
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
          onClick={(e) => { e.stopPropagation(); onRemove(attachment.id); }}
          className={cn(
            "prompt-attachment-remove absolute right-0 top-0 flex size-6 items-center justify-center rounded-full bg-background text-foreground shadow-sm",
            isHovered ? "opacity-100" : ""
          )}
          aria-label={`Remover ${attachment.name}`}
        >
          <CloseIcon />
        </button>
    </div>
  );
}

function AttachmentGalleryModal({ attachment, originRect, onClose }: {
  attachment: Attachment;
  originRect: DOMRect;
  onClose: () => void;
}) {
  void originRect;
  return <Modal title={attachment.name} onClose={onClose}>
    <img src={attachment.url} alt={attachment.name} className="prompt-attachment-preview" draggable={false}/>
  </Modal>;
}

export interface PromptInputProps {
  onSubmit?: (value: string, meta: { model: string; effort: string; attachments: File[] }) => void;
  placeholder?: string;
  className?: string;
  models?: string[];
  /** Para que tipo de trabalho cada modelo serve melhor, por rótulo. */
  modelInfo?: Record<string, { best: string; tags?: string[] }>;
  /** Nota no rodapé da lista de modelos (ex.: origem das descrições). */
  modelNote?: string;
  efforts?: string[];
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  maxAttachments?: number;
  /** Nome acessível do campo de texto. */
  ariaLabel?: string;
  /** Mantém o campo sempre aberto (não recolhe ao perder o foco). */
  alwaysExpanded?: boolean;
  /** Largura máxima quando aberto, em px. */
  expandedMaxWidth?: number;
  /** Mantém o texto depois de enviar (o texto é o briefing do projeto). */
  keepValueOnSubmit?: boolean;
  /** Rótulo do botão de enviar. */
  submitLabel?: string;
  disabled?: boolean;
  /** Modelo e intensidade iniciais. */
  defaultModel?: string;
  defaultEffort?: string;
  onSettingsChange?: (settings: { model: string; effort: string }) => void;
  /** Controles extras na barra de baixo, ao lado de modelo e intensidade (ex.: resolução). */
  toolbarExtra?: React.ReactNode;
  /** Conteúdo do painel de opções (abre pelo botão de ajustes do campo). */
  panel?: React.ReactNode;
  panelLabel?: string;
  /** Borda animada em volta do campo. */
  beam?: boolean;
}

export const PromptInput = React.forwardRef<HTMLDivElement, PromptInputProps>(
  (
    {
      onSubmit,
      placeholder = "Escreva aqui…",
      className,
      models = ["Padrão"],
      modelInfo,
      modelNote,
      efforts = ["Rápida", "Equilibrada", "Máxima"],
      defaultValue = "",
      value: controlledValue,
      onChange,
      maxAttachments = 6,
      ariaLabel = "Mensagem",
      alwaysExpanded = false,
      expandedMaxWidth = 480,
      keepValueOnSubmit = false,
      submitLabel = "Enviar",
      disabled = false,
      defaultModel,
      defaultEffort,
      onSettingsChange,
      toolbarExtra,
      panel,
      panelLabel = "Opções",
      beam = false,
    },
    ref
  ) => {
    const [expanded, setExpanded] = useState(alwaysExpanded);
    const [isSmoothResize, setIsSmoothResize] = useState(false);
    const [localValue, setLocalValue] = useState(defaultValue);
    const [modelState, setModel] = useState(defaultModel ?? models[0]);
    const selectedModel = models.includes(modelState) ? modelState : models[0];
    const [effortIndex, setEffortIndex] = useState(() => {
      const i = defaultEffort ? efforts.indexOf(defaultEffort) : -1;
      return i >= 0 ? i : Math.min(1, efforts.length - 1);
    });
    const [isModelSelectOpen, setIsModelSelectOpen] = useState(false);
    const [panelOpen, setPanelOpen] = useState(false);
    const [attachments, setAttachments] = useState<Attachment[]>([]);
    const [activeAttachment, setActiveAttachment] = useState<{ attachment: Attachment; rect: DOMRect } | null>(null);
    const [hoverStyle, setHoverStyle] = useState<React.CSSProperties>({ opacity: 0, transform: "translateY(0px) scale(0.95)", transition: "none" });
    const [containerHeight, setContainerHeight] = useState(116);
    const [toolbarHeight, setToolbarHeight] = useState(32);
    const [textareaHeight, setTextareaHeight] = useState(68);
    const [isScrolling, setIsScrolling] = useState(false);

    const isControlled = controlledValue !== undefined;
    const value = isControlled ? controlledValue : localValue;
    const hasValue = value.trim() !== "";
    const hasAttachments = attachments.length > 0;
    const canSend = hasValue && !disabled;

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const internalContainerRef = useRef<HTMLDivElement>(null);
    const topFadeRef = useRef<HTMLDivElement>(null);
    const bottomFadeRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const toolbarRef = useRef<HTMLDivElement>(null);
    const modelButtonRef = useRef<HTMLButtonElement>(null);
    const modelListRef = useRef<HTMLDivElement>(null);
    const panelButtonRef = useRef<HTMLButtonElement>(null);
    const modelListId = React.useId();
    const attachmentsRef = useRef<Attachment[]>([]);
    attachmentsRef.current = attachments;

    const updateFades = () => {
      const el = textareaRef.current;
      if (!el) return;
      const { scrollTop, scrollHeight, clientHeight } = el;
      if (topFadeRef.current) topFadeRef.current.style.opacity = Math.min(scrollTop / 20, 1).toString();
      if (bottomFadeRef.current) {
        const bottomScroll = scrollHeight - clientHeight - scrollTop;
        bottomFadeRef.current.style.opacity = Math.min(Math.max(bottomScroll - 16, 0) / 10, 1).toString();
      }
    };

    const handleValueChange = useCallback((val: string) => {
      setIsSmoothResize(true);
      if (!isControlled) setLocalValue(val);
      onChange?.(val);
    }, [isControlled, onChange]);

    const expand = () => { setIsSmoothResize(false); setExpanded(true); requestAnimationFrame(()=>textareaRef.current?.focus()); };

    useEffect(() => () => { attachmentsRef.current.forEach((a) => URL.revokeObjectURL(a.url)); }, []);

    useEffect(() => {
      if ((hasValue || hasAttachments) && !expanded) { setIsSmoothResize(false); setExpanded(true); }
    }, [hasValue, expanded, hasAttachments]);

    useEffect(() => { onSettingsChange?.({ model: selectedModel, effort: efforts[effortIndex] }); },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [selectedModel, effortIndex]);

    useEffect(() => {
      const el = textareaRef.current;
      if (!el) return;
      const currentHeight = el.style.height;
      el.style.transition = "none";
      el.style.height = "0px";
      const scrollHeight = el.scrollHeight;
      el.style.height = currentHeight;
      void el.offsetHeight;
      el.style.transition = "";
      const newHeight = Math.max(68, Math.min(scrollHeight, 160));
      el.style.height = `${newHeight}px`;
      setTextareaHeight(newHeight);
      setIsScrolling(scrollHeight > 160);
      setTimeout(updateFades, 0);
    }, [value, expanded]);

    useEffect(() => {
      setContainerHeight(Math.max(116, textareaHeight + toolbarHeight + 24));
      setTimeout(updateFades, 0);
    }, [textareaHeight,toolbarHeight]);

    useEffect(()=>{
      const el=toolbarRef.current;if(!el)return;
      const observer=new ResizeObserver(()=>setToolbarHeight(Math.ceil(el.getBoundingClientRect().height)));
      observer.observe(el);return()=>observer.disconnect();
    },[]);

    useEffect(() => {
      if (!panelOpen) return;
      const onOutside = (e: MouseEvent) => {
        // O painel ocupa espaço na página (não cobre o conteúdo); fechar ao clicar fora deslocaria a página sob o cursor.
        void e;
      };
      const onKey = (e: KeyboardEvent) => { if (e.key === "Escape"&&!document.querySelector('dialog[open]')) {e.preventDefault();setPanelOpen(false);panelButtonRef.current?.focus();} };
      document.addEventListener("mousedown", onOutside);
      document.addEventListener("keydown", onKey);
      return () => { document.removeEventListener("mousedown", onOutside); document.removeEventListener("keydown", onKey); };
    }, [panelOpen]);

    useEffect(() => {
      if (!isModelSelectOpen) return;
      modelListRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
      const onOutside = (e: MouseEvent) => {
        if (internalContainerRef.current && !internalContainerRef.current.contains(e.target as Node)) setIsModelSelectOpen(false);
      };
      document.addEventListener("mousedown", onOutside);
      return () => document.removeEventListener("mousedown", onOutside);
    }, [isModelSelectOpen]);

    const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
      if (internalContainerRef.current && internalContainerRef.current.contains(e.relatedTarget as Node)) return;
      setIsModelSelectOpen(false);
      setPanelOpen(false);
      if (!hasValue && !hasAttachments && !alwaysExpanded) {
        setIsSmoothResize(false);
        setExpanded(false);
        setIsModelSelectOpen(false);
      }
    };

    const handleSubmit = () => {
      if (!canSend) return;
      setIsSmoothResize(false);
      onSubmit?.(value, { model: selectedModel, effort: efforts[effortIndex], attachments: attachments.map((a) => a.file) });
      if (!keepValueOnSubmit) handleValueChange("");
      attachments.forEach((a) => URL.revokeObjectURL(a.url));
      setAttachments([]);
      if (!alwaysExpanded && !keepValueOnSubmit) setExpanded(false);
      setIsModelSelectOpen(false);
    };

    const cycleEffort = (e: React.MouseEvent) => {
      e.stopPropagation();
      setEffortIndex((prev) => (prev + 1) % efforts.length);
    };

    const addAttachment = (file: File, url: string, width: number, height: number) => {
      const id = `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`;
      setAttachments((prev) => [...prev, { id, file, url, name: file.name, width, height }]);
    };

    const handleFilesChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith("image/"));
      e.target.value = "";
      if (files.length === 0) return;
      const room = Math.max(0, maxAttachments - attachments.length);
      if (!expanded) { setIsSmoothResize(false); setExpanded(true); } else setIsSmoothResize(true);
      for (const file of files.slice(0, room)) {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => addAttachment(file, url, img.naturalWidth, img.naturalHeight);
        img.onerror = () => addAttachment(file, url, 800, 600);
        img.src = url;
      }
    };

    const removeAttachment = (id: string) => {
      setIsSmoothResize(true);
      setAttachments((prev) => {
        const target = prev.find((a) => a.id === id);
        if (target) URL.revokeObjectURL(target.url);
        return prev.filter((a) => a.id !== id);
      });
    };

    return (
      <>
        <div
          ref={(node) => {
            if (typeof ref === "function") ref(node);
            else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
            (internalContainerRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
          }}
          onBlur={handleBlur}
          className={cn("prompt-input relative flex flex-col w-full", className)}
          style={{
            maxWidth: expanded ? expandedMaxWidth : 320,
            transition: isSmoothResize ? "max-width 0.15s ease-out" : "max-width 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
          }}
        >
          <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFilesChosen} className="hidden" tabIndex={-1} aria-hidden="true" />

          <div
            aria-hidden={!hasAttachments||!expanded}
            inert={!expanded}
            style={{
              height: hasAttachments && expanded ? 68 : 0,
              transition: isSmoothResize ? "height 0.15s ease-out" : "height 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
            }}
            className="w-full relative z-0 overflow-hidden"
          >
            <div
              style={{
                position: "absolute", bottom: -8, left: 20, right: 20, height: 68,
                transform: hasAttachments && expanded ? "translateY(0)" : "translateY(100%)",
                opacity: hasAttachments && expanded ? 1 : 0,
                transition: isSmoothResize ? "transform 0.15s ease-out, opacity 0.15s ease-out" : "transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.3s ease-out",
              }}
              className="border border-border border-b-0 bg-muted rounded-t-2xl px-2 pt-2 pb-1 flex items-start gap-2 overflow-x-auto"
            >
              {attachments.map((attachment, index) => (
                <AttachmentThumb key={attachment.id} attachment={attachment} index={index} onRemove={removeAttachment} onOpen={(a, rect) => setActiveAttachment({ attachment: a, rect })} />
              ))}
            </div>
          </div>

          <MaybeBeam on={beam}>
          <div
            onMouseDown={(e) => {
              if (expanded && e.target !== textareaRef.current && !(e.target as HTMLElement).closest("button")) {
                e.preventDefault();
                textareaRef.current?.focus();
              }
            }}
            style={{
              borderRadius: 24,
              height: expanded ? containerHeight : 48,
              transition: isSmoothResize ? SMOOTH_HEIGHT_TRANSITION : SPRING_TRANSITION,
              overflow: expanded ? "visible" : "hidden",
            }}
            className={cn(
              "prompt-input-body relative w-full border border-border bg-card shadow-sm focus-within:border-ring/40 focus-within:ring-1 focus-within:ring-ring/20 z-10",
              expanded ? "cursor-text" : "cursor-default"
            )}
          >
            <textarea
              ref={textareaRef}
              tabIndex={expanded?0:-1}
              aria-hidden={!expanded}
              onFocus={()=>{if(!expanded)setExpanded(true)}}
              value={value}
              onChange={(e) => handleValueChange(e.target.value)}
              onScroll={updateFades}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  handleSubmit();
                }
                if (e.key === "Escape" && !hasValue && !hasAttachments && !alwaysExpanded) {
                  setIsSmoothResize(false);
                  setExpanded(false);
                  setIsModelSelectOpen(false);
                }
              }}
              placeholder={placeholder}
              aria-label={ariaLabel}
              style={{
                transition: isSmoothResize ? "height 0.15s ease-out" : "opacity 0.3s ease-out, transform 0.3s ease-out, height 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
              }}
              className={cn(
                "absolute top-0 inset-x-0 z-[1] w-full resize-none bg-transparent pl-4 pr-12 py-3.5 text-base leading-[24px] text-foreground outline-none placeholder:text-muted-foreground/80 cursor-text",
                expanded ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-95 -translate-y-1 pointer-events-none",
                isScrolling ? "overflow-y-auto" : "overflow-y-hidden"
              )}
            />

            <div ref={topFadeRef} className="absolute left-4 right-12 top-0 z-[2] h-8 bg-gradient-to-b from-card via-card/90 to-transparent pointer-events-none" style={{ opacity: 0 }} />
            <div
              ref={bottomFadeRef}
              className="absolute left-4 right-12 z-[2] h-8 bg-gradient-to-t from-card via-card/90 to-transparent pointer-events-none"
              style={{ opacity: 0, top: `${textareaHeight - 32}px` }}
            />

            <button
              type="button"
              onClick={expand}
              tabIndex={expanded ? -1 : 0}
              className={cn(
                "absolute inset-x-0 top-0 z-[1] cursor-text pl-4 pr-12 py-[13px] text-left text-sm font-medium leading-[22px] text-muted-foreground/80 outline-none transition-all duration-300",
                !expanded ? "opacity-100" : "opacity-0 pointer-events-none"
              )}
              aria-label="Abrir campo de texto"
            >
              {placeholder}
            </button>

            <div
              ref={toolbarRef}
              inert={!expanded}
              aria-hidden={!expanded}
              className={cn(
                "prompt-input-toolbar absolute bottom-2 left-3 right-12 z-[10] flex items-center gap-0 transition-all duration-300",
                expanded ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 translate-y-2 pointer-events-none"
              )}
            >
              {models.length > 0 && (
                <div className="prompt-input-model relative">
                  <button
                    type="button"
                    ref={modelButtonRef}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => { e.stopPropagation(); setIsModelSelectOpen((prev) => !prev); }}
                    aria-haspopup="listbox"
                    aria-expanded={isModelSelectOpen}
                    aria-controls={modelListId}
                    onKeyDown={e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setIsModelSelectOpen(true)}}}
                    className={cn(
                      "group flex items-center gap-1 rounded-full px-2 py-1 text-foreground/60 transition-all duration-200 outline-none hover:bg-accent/60 hover:text-foreground cursor-pointer",
                      isModelSelectOpen && "bg-accent/60 text-foreground"
                    )}
                    aria-label={`Escolher modelo. Atual: ${selectedModel}`}
                  >
                    <Cpu size={14} aria-hidden="true" className="opacity-70 group-hover:opacity-100" />
                    <span className="text-xs font-semibold select-none"><MorphingText text={selectedModel} /></span>
                  </button>

                </div>
              )}

              {efforts.length > 0 && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={cycleEffort}
                  aria-label={`Intensidade: ${efforts[effortIndex]}. Toque para mudar.`}
                  className="group flex items-center gap-1 rounded-full px-2 py-1 text-foreground/60 transition-all duration-200 hover:bg-accent/60 hover:text-foreground outline-none cursor-pointer"
                >
                  <DynamicBarsIcon level={efforts[effortIndex]} index={effortIndex} total={efforts.length} />
                  <span className="text-xs font-semibold select-none"><MorphingText text={efforts[effortIndex]} /></span>
                </button>
              )}

              {toolbarExtra}

              {panel && (
                <button
                  type="button"
                  ref={panelButtonRef}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => { e.stopPropagation(); setPanelOpen((v) => !v); setIsModelSelectOpen(false); }}
                  aria-expanded={panelOpen}
                  aria-label={panelLabel}
                  title={panelLabel}
                  className={cn(
                    "ml-auto flex size-7 items-center justify-center rounded-full text-foreground/60 transition-all duration-200 hover:bg-accent/60 hover:text-foreground outline-none cursor-pointer",
                    panelOpen && "bg-accent/60 text-foreground"
                  )}
                >
                  <SlidersHorizontal size={15} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                disabled={attachments.length >= maxAttachments}
                aria-label="Adicionar foto"
                className={cn("flex size-7 items-center justify-center rounded-full text-foreground/60 transition-all duration-200 hover:bg-accent/60 hover:text-foreground outline-none cursor-pointer disabled:opacity-40 disabled:pointer-events-none", !panel && "ml-auto")}
              >
                <PlusIcon />
              </button>
            </div>

            <button
              type="button"
              onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onClick={(e) => { e.preventDefault(); handleSubmit(); }}
              disabled={!canSend}
              aria-label={submitLabel}
              style={{ borderRadius: 9999 }}
              className="prompt-input-submit absolute right-2 bottom-2 z-[10] flex h-8 w-8 items-center justify-center bg-primary text-primary-foreground transition-all duration-300 hover:opacity-90 outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowUpIcon />
            </button>
          </div>
          </MaybeBeam>
          <div
                    ref={modelListRef}
                    id={modelListId}
                    role="listbox"
                    aria-label="Modelos"
                    inert={!isModelSelectOpen}
                    aria-hidden={!isModelSelectOpen}
                    onKeyDown={e=>{
                      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setIsModelSelectOpen(false);modelButtonRef.current?.focus();return;}
                      if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
                      const options=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=option]'));
                      const i=options.indexOf(document.activeElement as HTMLButtonElement);
                      const next=e.key==='Home'?0:e.key==='End'?options.length-1:(i+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
                      e.preventDefault();options[next]?.focus();
                    }}
                    style={{ transformOrigin: "top left" }}
                    onMouseLeave={() => setHoverStyle((prev) => ({ ...prev, opacity: 0, transition: "opacity 0.2s ease-in" }))}
                    className={cn(
                      "absolute left-3 top-full mt-2 z-50 w-96 max-w-[calc(100vw-2rem)] max-h-[min(70vh,560px)] overflow-y-auto rounded-2xl border border-border bg-card p-1 shadow-xl flex flex-col gap-0.5 transition-all duration-300",
                      isModelSelectOpen ? "opacity-100 scale-100 translate-y-0 pointer-events-auto" : "opacity-0 scale-95 translate-y-3 pointer-events-none"
                    )}
                  >
                    <div className="relative flex flex-col gap-0.5">
                      <div style={hoverStyle} className="absolute left-0 right-0 top-0 h-8 -z-10 rounded-xl bg-accent pointer-events-none" />
                      {models.map((model) => { const info = modelInfo?.[model]; return (
                        <button
                          key={model}
                          type="button"
                          role="option"
                          tabIndex={model === selectedModel?0:-1}
                          aria-selected={model === selectedModel}
                          onMouseDown={(e) => e.preventDefault()}
                          onMouseEnter={(e) => { const el = e.currentTarget; setHoverStyle((prev) => ({
                            opacity: 1,
                            height: el.offsetHeight,
                            transform: `translateY(${el.offsetTop}px) scale(1)`,
                            transition: prev.opacity === 0 ? "opacity 0.15s ease-out" : "transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275), height 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.15s ease",
                          })); }}
                          onClick={(e) => { e.stopPropagation(); setModel(model); setIsModelSelectOpen(false);modelButtonRef.current?.focus(); }}
                          className={cn(
                            "relative flex w-full gap-2 rounded-xl px-2.5 text-left text-xs font-medium outline-none active:scale-[0.98] cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--coral)]",
                            info ? "items-start py-2.5" : "h-8 items-center py-1.5",
                            model === selectedModel ? "text-foreground" : "text-foreground/75"
                          )}
                        >
                          <Cpu size={14} aria-hidden="true" className={cn("shrink-0 opacity-70", info && "mt-px")} />
                          {info ? (
                            <span className="grid min-w-0 gap-1">
                              <span className="truncate">{model}</span>
                              <span className="text-[11.5px] font-normal leading-snug text-foreground/60">{info.best}</span>
                              {info.tags && info.tags.length > 0 && (
                                <span className="flex flex-wrap gap-1">{info.tags.map((t) => <span key={t} className="model-tag">{t}</span>)}</span>
                              )}
                            </span>
                          ) : <span className="truncate">{model}</span>}
                        </button>
                      ); })}
                    </div>
                    {modelNote && <p className="px-2.5 pb-1.5 pt-2 text-[11px] leading-snug text-foreground/50 border-t border-border mt-1">{modelNote}</p>}
                  </div>
          {panel && panelOpen && (
            <div
              role="region"
              aria-label={panelLabel}
              className="relative mt-2 rounded-3xl border border-border bg-card p-4 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200"
            >
              {panel}
            </div>
          )}
        </div>

        {activeAttachment && (
          <AttachmentGalleryModal attachment={activeAttachment.attachment} originRect={activeAttachment.rect} onClose={() => setActiveAttachment(null)} />
        )}
      </>
    );
  }
);

PromptInput.displayName = "PromptInput";



