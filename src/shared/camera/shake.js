// 鏡頭震動（trauma 模型）：state 需有 trauma（0～1）與 shakeT；強度 = trauma²
// opts：maxOffset（最大位移）、decay（每秒衰減）、scale（距離倍率）
export function addTrauma(state, k) { state.trauma = Math.min(1, (state.trauma || 0) + k); }
export function applyShake(camera, state, dt, { maxOffset = 0.9, decay = 1.6, scale = 1 } = {}) {
  if (!(state.trauma > 0.001)) return;
  state.shakeT = (state.shakeT || 0) + dt * 32; const t2 = state.trauma * state.trauma * maxOffset * scale;
  camera.position.x += Math.sin(state.shakeT * 1.13) * t2 * 0.6; camera.position.y += Math.sin(state.shakeT * 1.71 + 1) * t2; camera.position.z += Math.sin(state.shakeT * 0.93 + 2) * t2 * 0.6;
  camera.rotation.z += Math.sin(state.shakeT * 0.77) * state.trauma * state.trauma * 0.012;
  state.trauma = Math.max(0, state.trauma - decay * dt);
}
