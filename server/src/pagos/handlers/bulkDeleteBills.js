import { supabase } from '../../lib/supabaseClient.js';
import { canViewAllBills, resolveActorIsTi } from '../access.js';
import { getTiScopeSupport } from '../tiScope.js';

const normalizeIdList = (ids) => {
  if (!Array.isArray(ids)) return [];
  return ids.map((id) => String(id).trim()).filter(Boolean);
};

export const bulkDeletePagosBills = async (pagosUser, ids) => {
  const idList = normalizeIdList(ids);
  if (idList.length === 0) {
    const error = new Error('IDs inválidos');
    error.statusCode = 400;
    throw error;
  }

  const actorId = pagosUser.id;
  const viewAll = await canViewAllBills(pagosUser);
  const actorIsTi = await resolveActorIsTi(pagosUser);
  let deletedCount = 0;

  if (viewAll) {
    const scope = await getTiScopeSupport();
    let deleteQuery = supabase.from('utility_bills').delete().in('id', idList);
    if (scope.bills) {
      deleteQuery = deleteQuery.eq('is_ti', actorIsTi);
    }
    const { data: deletedRows, error: deleteError } = await deleteQuery.select('id');

    if (deleteError) {
      console.error('Error en bulk delete coordinador:', deleteError);
      const error = new Error('Error al eliminar facturas');
      error.statusCode = 500;
      throw error;
    }
    deletedCount = deletedRows?.length ?? 0;
  } else {
    const { data: rpcRows, error: rpcError } = await supabase.rpc('bulk_delete_utility_bills', {
      p_actor_id: actorId,
      p_ids: idList,
    });

    if (rpcError) {
      console.error('Error en bulk delete RPC:', rpcError);
      const error = new Error('Error al eliminar facturas');
      error.statusCode = 500;
      throw error;
    }

    if (Array.isArray(rpcRows)) {
      deletedCount = rpcRows.length;
    }
  }

  if (deletedCount === 0) {
    const error = new Error('No se pudieron eliminar las facturas');
    error.statusCode = 403;
    throw error;
  }

  return {
    message: `${deletedCount} facturas eliminadas`,
    deletedCount,
  };
};
