import { isTableId } from "@/domain/collection";
import { MissingTable, TableEditorRoute } from "@/features/tables/TableEditorRoute";

export default async function EditTablePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const number = Number(id);
  if (!/^\d+$/.test(id) || !isTableId(number)) return <MissingTable />;
  return <TableEditorRoute id={number} />;
}
