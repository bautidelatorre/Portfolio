import { getStudios } from "@/lib/actions/studios";
import { StudiosManager } from "@/components/admin/StudiosManager";

export default async function StudiosPage() {
  const studios = await getStudios();
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold">Estudios para contactar</h1>
      <p className="mt-1 text-sm text-muted">
        Registro de estudios a los que ofrecerles tus servicios, con el mail ya armado en
        español o inglés según el estudio.
      </p>
      <StudiosManager studios={studios} />
    </div>
  );
}
