        宏任务结束
            │
        微任务清空
            │
    ══ requestAnimationFrame ══  ← 渲染前执行
            │
         渲染（layout → paint → composite）
            │
    ══ requestIdleCallback ════  ← 渲染后、有空闲才执行
            │
       下一帧 / 宏任务
       