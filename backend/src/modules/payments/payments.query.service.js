import { createSupabaseClient } from "../../config/supabase.js";

const paymentSelect = `
  payment_id,
  verification_id,
  loan_id,
  borrower_id,
  payment_date,
  amount,
  verification:area_verifications(
    verification_id,
    area_id,
    collector_id,
    collection_date,
    system_total,
    counted_cash,
    verified_by,
    created_at,
    area:areas(area_number, area_name),
    collector:collectors(collector_id, full_name)
  ),
  loan:loans!payments_loan_id_borrower_id_fkey(
    loan_id,
    loan_type,
    principal,
    term_days,
    start_date,
    due_date,
    is_current
  ),
  borrower:borrowers!payments_borrower_id_fkey(
    borrower_id,
    full_name
  )
`;

const toPaymentView = (payment) => ({
  payment_id: payment.payment_id,
  verification_id: payment.verification_id,
  loan_id: payment.loan_id,
  loan_type: payment.loan?.loan_type ?? null,
  loan_principal: payment.loan?.principal ?? null,
  loan_due_date: payment.loan?.due_date ?? null,
  loan_is_current: payment.loan?.is_current ?? null,
  borrower_id: payment.borrower_id,
  borrower_name: payment.borrower?.full_name ?? null,
  payment_date: payment.payment_date,
  amount: payment.amount,
  verification: payment.verification
    ? {
        verification_id: payment.verification.verification_id,
        area_id: payment.verification.area_id,
        area_number: payment.verification.area?.area_number ?? null,
        area_name: payment.verification.area?.area_name ?? null,
        collector_id: payment.verification.collector_id,
        collector_name: payment.verification.collector?.full_name ?? null,
        collection_date: payment.verification.collection_date,
        system_total: payment.verification.system_total,
        counted_cash: payment.verification.counted_cash,
        verified_by: payment.verification.verified_by,
        verified_at: payment.verification.created_at,
      }
    : null,
});

export const getPayments = async (supabase, filters = {}) => {
  let query = supabase
    .from("payments")
    .select(paymentSelect)
    .order("payment_date", { ascending: false });

  if (filters.borrower_id) {
    query = query.eq("borrower_id", filters.borrower_id);
  }
  if (filters.verification_id) {
    query = query.eq("verification_id", filters.verification_id);
  }
  if (filters.date_from) {
    query = query.gte("payment_date", filters.date_from);
  }
  if (filters.date_to) {
    query = query.lte("payment_date", filters.date_to);
  }
  if (filters.limit) {
    query = query.limit(filters.limit);
  }
  if (filters.offset) {
    query = query.range(filters.offset, filters.offset + (filters.limit || 100) - 1);
  }

  const { data, error } = await query;

  if (error) {
    const dbError = new Error("Unable to load payments");
    dbError.statusCode = 500;
    dbError.cause = error;
    throw dbError;
  }

  return (data ?? []).map(toPaymentView);
};


export const getBorrowerPayments = async (supabase, borrowerId, { date_from, date_to, limit = 100, offset = 0 } = {}) => {
  return getPayments(supabase, { borrower_id: borrowerId, date_from, date_to, limit, offset });
};

export const getAreaPayments = async (supabase, areaId, { date, limit = 100, offset = 0 } = {}) => {
  // First get verification for this area+date, then get payments
  if (!date) {
    // If no date specified, get all verifications for this area and their payments
    const { data: verifications, error: verError } = await supabase
      .from("area_verifications")
      .select("verification_id")
      .eq("area_id", areaId);

    if (verError) {
      const dbError = new Error("Unable to load verifications for area");
      dbError.statusCode = 500;
      dbError.cause = verError;
      throw dbError;
    }

    const verificationIds = (verifications ?? []).map((v) => v.verification_id);
    if (verificationIds.length === 0) {
      return [];
    }

    return getPayments(supabase, { verification_id: verificationIds[0], limit, offset });
  }

  // Get verification for specific date
  const { data: verification, error: verError } = await supabase
    .from("area_verifications")
    .select("verification_id")
    .eq("area_id", areaId)
    .eq("collection_date", date)
    .maybeSingle();

  if (verError) {
    const dbError = new Error("Unable to load verification for area");
    dbError.statusCode = 500;
    dbError.cause = verError;
    throw dbError;
  }

  if (!verification) {
    return [];
  }

  return getPayments(supabase, { verification_id: verification.verification_id, limit, offset });
};


export const getVerificationPayments = async (supabase, verificationId, { limit = 100, offset = 0 } = {}) => {
  return getPayments(supabase, { verification_id: verificationId, limit, offset });
};