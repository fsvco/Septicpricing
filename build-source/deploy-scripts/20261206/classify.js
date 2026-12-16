const PUMP_RE = /pumper|hauler|maintainer \(pumping\)/i;
const INST_RE = /installer/i;
const MAINT_RE = /inspector|service provider|maintenance provider/i;
function svcType(lt) { lt = String(lt || ''); const p = PUMP_RE.test(lt), i = INST_RE.test(lt), m = MAINT_RE.test(lt); if (p && i) return 'both'; if (p) return 'pumper'; if (i && !m) return 'installer'; if (i || m || /designer/i.test(lt)) return 'other'; return 'unknown'; }
