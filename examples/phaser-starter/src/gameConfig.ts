/** 场景键由入口和各场景共用，供场景切换时引用。 */
export const SceneKey = {
  Play: 'play',
  Result: 'result',
} as const;

/** 逻辑分辨率固定，由 Scale Manager 负责显示缩放。 */
export const GameSize = { width: 800, height: 500 } as const;

export const GameStyle = {
  background: '#112629',
  fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
} as const;
