// The command-line sweep and its unit tests share this release-check rule.
export function failingAuditRows(rows){
  return rows.filter(row=>row.overflow||row.issues.length>0);
}
