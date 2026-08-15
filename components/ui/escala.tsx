import { Menisco, NIVELES } from "@/components/ui/menisco";

const TONO = ["text-apagado-claro","text-azul-300","text-azul-600","text-lavanda-600","text-menta-300","text-menta-600"];

/** Leyenda de los seis niveles: enseña a leer el símbolo antes de usarlo. */
export function Escala({ nota }: { nota?: string }) {
  return (
    <div className="flex flex-wrap items-end gap-4 border-b border-filo-fila pb-6">
      {NIVELES.map((n, i) => (
        <span key={n} className="flex flex-col items-center gap-2">
          <Menisco nivel={n} className={`h-8 w-8 ${TONO[i]}`} />
          <span className="sai-num text-cuerpo-s font-dato text-apagado-claro">{n}</span>
        </span>
      ))}
      {nota && <p className="ml-auto max-w-medida self-center text-cuerpo-s text-apagado">{nota}</p>}
    </div>
  );
}
