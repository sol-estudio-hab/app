import { type ReactNode, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { DOCUMENTOS_LEGALES, FECHA_LEGAL } from '../../lib/legal'

/** Estructura común de las páginas legales: título, fecha de la versión y enlaces a los demás documentos. */
export default function PaginaLegal({ titulo, children }: { titulo: string; children: ReactNode }) {
  const { pathname } = useLocation()

  useEffect(() => {
    const anterior = document.title
    document.title = `${titulo} — Sol Estudio Hab`
    return () => {
      document.title = anterior
    }
  }, [titulo])

  return (
    <article className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-marca-900">{titulo}</h1>
      <p className="mt-1 text-xs text-slate-500">Versión del {FECHA_LEGAL}</p>

      <div className="mt-5 flex flex-col gap-6 text-sm leading-relaxed text-slate-700">{children}</div>

      <nav className="mt-10 border-t border-slate-200 pt-4 text-sm" aria-label="Otros documentos">
        <p className="font-semibold text-slate-900">Otros documentos</p>
        <ul className="mt-2 flex flex-col gap-1">
          {DOCUMENTOS_LEGALES.filter((documento) => documento.to !== pathname).map((documento) => (
            <li key={documento.to}>
              <Link to={documento.to} className="text-marca-700 underline">
                {documento.etiqueta}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </article>
  )
}

export function Seccion({ id, titulo, children }: { id?: string; titulo: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-4">
      <h2 className="text-base font-semibold text-slate-900">{titulo}</h2>
      <div className="mt-2 flex flex-col gap-2">{children}</div>
    </section>
  )
}

export function Lista({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((item, indice) => (
        <li key={indice}>{item}</li>
      ))}
    </ul>
  )
}
