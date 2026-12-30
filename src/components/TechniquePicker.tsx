import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Droplets, Feather, Footprints, Goal, Hand, Laugh, LayoutGrid, Shuffle, Skull } from "lucide-react";
import { attackModes, techniques, type AttackMode } from "@/game/homeTechniques";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

const icons = { auto:Shuffle, slap:Hand, peck:Feather, kick:Footprints, venom:Droplets, laugh:Laugh,
  soccer:Goal, headbutt:Skull, uppercut:ArrowUpRight };
const names = { ...techniques, auto:"Combo" };

export function TechniquePicker({ mode, change, progress }: {
  mode: AttackMode; change: (choice:AttackMode) => void; progress:number;
}) {
  const [open,setOpen] = useState(false);
  const start = useRef<number | undefined>(undefined);
  const hold = useRef<number | undefined>(undefined);
  const skipClick = useRef(false);
  const Icon = icons[mode];
  const step = (direction:number) => change(attackModes[(attackModes.indexOf(mode)+direction+attackModes.length)%attackModes.length]);
  function cancel() {
    window.clearTimeout(hold.current);
    start.current = undefined;
  }
  useEffect(() => {
    window.addEventListener("blur",cancel);
    return () => { cancel(); window.removeEventListener("blur",cancel); };
  },[]);
  return <div className="technique-picker">
    <button type="button" aria-label={`Następna technika. Teraz: ${names[mode]}`} aria-keyshortcuts="E"
      title="Następny cios · E lub prawy przycisk myszy" className="technique-cycle"
      onPointerDown={event=>{
        if (!event.isPrimary || event.button!==0) return;
        skipClick.current = false;
        start.current = event.clientX;
        event.currentTarget.setPointerCapture(event.pointerId);
        hold.current = window.setTimeout(()=>{skipClick.current=true; start.current=undefined; setOpen(true);},450);
      }}
      onPointerMove={event=>{
        if (event.isPrimary && start.current!==undefined && Math.abs(event.clientX-start.current)>10) window.clearTimeout(hold.current);
      }}
      onPointerCancel={cancel} onLostPointerCapture={cancel}
      onPointerUp={event=>{
        if (!event.isPrimary || start.current===undefined) return;
        const dx = event.clientX-start.current;
        cancel();
        if (Math.abs(dx)>=20) { skipClick.current=true; step(dx<0 ? 1 : -1); }
      }}
      onClick={event=>{ if (!skipClick.current || event.detail===0) step(1); skipClick.current=false; }}>
      <Icon aria-hidden size={19}/>
      <span>{mode==="uppercut"?"Hak":mode==="soccer"?"Soccer":mode==="peck"?"Dziób":names[mode]}</span>
    </button>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="technique-grid-trigger" aria-label="Wybierz technikę ataku">
        <LayoutGrid aria-hidden size={18}/><span>Wybór</span>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" sideOffset={8} collisionPadding={8}
        aria-label="Techniki ataku" className="technique-sheet">
        <div className="flex items-center justify-between"><strong>Techniki ataku</strong>
          <span className="text-xs tabular-nums">Seria {progress}/3</span>
        </div>
        <p>Trzy różne ciosy w serii dają +10% przy trzecim. Combo zmienia ciosy automatycznie.</p>
        <div className="technique-grid">
          {attackModes.map(id=>{
            const Glyph = icons[id];
            return <button type="button" key={id} aria-pressed={mode===id}
              onClick={()=>{change(id);setOpen(false);}}>
              <Glyph size={22} aria-hidden />{names[id]}
              {mode===id && <Check size={14} className="absolute right-1 top-1" aria-hidden />}
            </button>;
          })}
        </div>
        <p>Stuknij ikonę przy Uniku lub przesuń po niej palcem. Na komputerze użyj E lub prawego przycisku myszy.</p>
      </PopoverContent>
    </Popover>
  </div>;
}
