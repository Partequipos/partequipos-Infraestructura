import { resolvePagosUserFromRequest } from '../../server/src/pagos/vercelAuth.js';
import { bulkDeletePagosBills } from '../../server/src/pagos/handlers/bulkDeleteBills.js';
import { readJsonBody } from '../../server/src/pagos/vercelRequest.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST' });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return res.status(400).json({ error: 'JSON inválido' });
  }

  try {
    const pagosUser = await resolvePagosUserFromRequest(req);
    const result = await bulkDeletePagosBills(pagosUser, body?.ids);

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(result);
  } catch (error) {
    const status = error?.statusCode || 500;
    return res.status(status).json({
      error: error instanceof Error ? error.message : 'Error al eliminar facturas',
    });
  }
}
