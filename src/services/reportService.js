/**
 * Denuncias (reports) — dominio SUPABASE-ONLY desde CH-01 A4.
 *
 * Contrato: docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md
 * Las ramas Firestore heredadas se retiraron quirúrgicamente porque el
 * equivalente Supabase está completo: RLS de lectura/escritura por dueño o
 * admin (`reporter_id = auth.uid() or is_admin_user()`) y RPC
 * `admin_update_report_status`, que además inserta la notificación al
 * denunciante del lado servidor (migración 202608270013).
 *
 * Con Supabase apagado estas funciones lanzan `SUPABASE_REQUIRED_FOR_REPORTS`
 * (mismo criterio que `createReport`), en lugar de escribir/leer Firestore.
 */
import { supabase, isSupabaseAuthEnabled } from '@/config/supabase';
import { createSystemNotification, NOTIFICATION_TYPES } from '@/services/systemNotificationsService';

/**
 * Crea una nueva denuncia en Supabase cuando el flujo Supabase-first está configurado
 * @param {object} reportData - Datos de la denuncia
 * @returns {Promise<string>} ID de la denuncia creada
 */
export const createReport = async (reportData) => {
  if (!isSupabaseAuthEnabled()) {
    throw new Error('SUPABASE_REQUIRED_FOR_REPORTS');
  }

  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user?.id) throw new Error('Debes estar autenticado para enviar una denuncia');
  const reason = reportData.reason || reportData.type || reportData.reasonKey || 'other';
  const description = reportData.description || (reason ? `Reporte: ${reason}` : 'Reporte enviado');
  const safeDescription = description.length >= 10 ? description : `Reporte: ${description}`;
  const { data, error } = await supabase.from('reports').insert({
    reporter_id: authData.user.id,
    reported_user_id: reportData.reportedUserId || reportData.targetId || null,
    message_id: reportData.messageId || null,
    private_message_id: reportData.privateMessageId || null,
    reason: String(reason).slice(0, 120),
    details: String(safeDescription).slice(0, 1000),
    status: 'open',
  }).select('id').single();
  if (error) throw error;
  try {
    await createSystemNotification(authData.user.id, {
      type: NOTIFICATION_TYPES.ANNOUNCEMENT,
      title: 'Reporte recibido',
      message: 'Tu reporte fue registrado y pasa a revisión según la configuración del sitio.',
      icon: '📋',
      priority: 'high',
      createdBy: 'system',
    });
  } catch (notificationError) {
    console.warn('[REPORTS] No se pudo crear el aviso Supabase:', notificationError?.message || notificationError);
  }
  return data.id;
};

/**
 * Obtiene todas las denuncias (SOLO ADMIN)
 * @param {string} status - Filtrar por estado (opcional)
 * @returns {Promise<Array>} Lista de denuncias
 */
export const getAllReports = async (status = null) => {
  if (!isSupabaseAuthEnabled()) throw new Error('SUPABASE_REQUIRED_FOR_REPORTS');
  let request = supabase.from('reports').select('*').order('created_at', { ascending: false }).limit(200);
  if (status) request = request.eq('status', status === 'pending' ? 'open' : status);
  const { data, error } = await request;
  if (error) throw error;
  return (data || []).map((row) => ({ id: row.id, reporterId: row.reporter_id, reportedUserId: row.reported_user_id, messageId: row.message_id, privateMessageId: row.private_message_id, reason: row.reason, description: row.details, status: row.status, createdAt: row.created_at, resolvedAt: row.resolved_at }));
};

/**
 * Obtiene las denuncias de un usuario específico
 * @param {string} userId - ID del usuario
 * @returns {Promise<Array>} Lista de denuncias del usuario
 */
export const getUserReports = async (userId) => {
  if (!isSupabaseAuthEnabled()) throw new Error('SUPABASE_REQUIRED_FOR_REPORTS');
  const { data: authData } = await supabase.auth.getUser();
  if (authData?.user?.id !== userId) return [];
  const { data, error } = await supabase.from('reports').select('*').eq('reporter_id', userId).order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  return (data || []).map((row) => ({ id: row.id, reporterId: row.reporter_id, reportedUserId: row.reported_user_id, messageId: row.message_id, privateMessageId: row.private_message_id, reason: row.reason, description: row.details, status: row.status, createdAt: row.created_at, resolvedAt: row.resolved_at }));
};

/**
 * Actualiza el estado de una denuncia (SOLO ADMIN)
 * @param {string} reportId - ID de la denuncia
 * @param {string} newStatus - Nuevo estado
 * @param {string} reviewNotes - Notas del revisor
 * @returns {Promise<boolean>} true si se actualizó
 *
 * CH-01 A4: la rama Firestore se retiró. La notificación al denunciante la
 * inserta el RPC `admin_update_report_status` del servidor (migración 013),
 * por lo que el aviso duplicado desde el cliente ya no es necesario.
 * `reporterId` se mantiene en la firma pública por compatibilidad con los
 * llamadores existentes, aunque el RPC resuelve el destinatario por su cuenta.
 */
export const updateReportStatus = async (reportId, newStatus, reviewNotes = null, reporterId = null) => {
  void reporterId; // compatibilidad de firma; el destinatario lo resuelve el RPC
  if (!isSupabaseAuthEnabled()) throw new Error('SUPABASE_REQUIRED_FOR_REPORTS');
  const { data, error } = await supabase.rpc('admin_update_report_status', { target_report_id: reportId, next_status: newStatus === 'rejected' ? 'dismissed' : newStatus, reviewer_notes: reviewNotes });
  if (error) throw error;
  return Boolean(data);
};

/**
 * Obtiene estadísticas de denuncias
 * @returns {Promise<object>} Estadísticas
 */
export const getReportStats = async () => {
  if (!isSupabaseAuthEnabled()) throw new Error('SUPABASE_REQUIRED_FOR_REPORTS');
  const rows = await getAllReports();
  const stats = { total: rows.length, pending: 0, reviewing: 0, resolved: 0, dismissed: 0, byType: { acoso: 0, violencia: 0, drogas: 0, ventas: 0, otras: 0 } };
  rows.forEach((row) => {
    const status = row.status === 'open' ? 'pending' : row.status;
    if (Object.prototype.hasOwnProperty.call(stats, status)) stats[status] += 1;
    if (Object.prototype.hasOwnProperty.call(stats.byType, row.reason)) stats.byType[row.reason] += 1;
  });
  return stats;
};
