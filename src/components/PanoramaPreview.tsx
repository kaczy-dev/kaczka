import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { KeyboardEventHandler, ReactElement, ReactNode } from "react";

export function PanoramaPreview({
  title,
  src,
  alt,
  caption,
  closeLabel,
  fullscreen = false,
  footer,
  onKeyDown,
  onOpenChange,
  children,
}: {
  title: string;
  src: string;
  alt: string;
  caption?: string;
  closeLabel: string;
  fullscreen?: boolean;
  footer?: ReactNode;
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
  onOpenChange?: (open: boolean) => void;
  children: ReactElement;
}) {
  return (
    <Dialog.Root onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="map-overlay" />
        <Dialog.Content className={fullscreen ? "map-dialog map-dialog-full" : "map-dialog"} aria-describedby={undefined} onKeyDown={onKeyDown}>
          <header>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close aria-label={closeLabel}><X size={20} aria-hidden /></Dialog.Close>
          </header>
          <img src={src} alt={alt} width={1280} height={853} />
          {caption && <p>{caption}</p>}
          {footer}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
