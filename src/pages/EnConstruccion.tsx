import { Hammer } from 'lucide-react'
import { Vacio } from '../components/ui'

export function EnConstruccion({ titulo }: { titulo: string }) {
  return (
    <div>
      <h1 className="mb-5 text-2xl font-extrabold">{titulo}</h1>
      <Vacio icono={<Hammer className="size-6" aria-hidden="true" />} titulo="Muy pronto" texto="Esta sección se está terminando." />
    </div>
  )
}
