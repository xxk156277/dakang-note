### Redux 对比 useContext + useReducer

直接用 Context+useReducer 处理简单状态没问题，但复杂场景下 Redux 有不可替代的优势。比如 Redux 有完善的中间件生态，像 Saga 处理复杂异步、logger 打印状态变更，这些靠 Context 自己实现很麻烦。还有 Redux 的开发者工具，能时间旅行调试、查看每一步 action 和 state 变化，排查问题效率高很多。另外大型应用里 Redux 的状态管理更规范，结合 Toolkit 能统一代码风格，多人协作时更容易维护。

### Redux、Zustand、Context 怎么选

状态管理工具的选型我一般从几个维度考虑：状态复杂度、更新频率、性能要求以及团队规模。

如果是简单的跨组件状态，比如主题、用户信息，我会优先用 Context，因为它足够轻量

如果是中等复杂度业务，我更倾向用 Zustand，它的 API 简洁、性能好，而且支持按需订阅，适合大多数前端业务场景

但如果是大型项目或者状态逻辑非常复杂，比如有严格的数据流和副作用管理需求，我会选择 Redux Toolkit，它在可维护性、调试能力和团队协作上更有优势。

实际项目中我一般不会只用一种方案，而是 Context + Zustand 或 Redux 组合使用，根据不同状态类型分层管理。

基本上已经够用了，然后想继续深化可以看看：

- Redux Toolkit 内部原理（Immer、createSlice）
- Zustand 实现机制（订阅 + useSyncExternalStore）
- 如何设计状态分层（UI State / Server State / Global State）

### Redux-Saga

本质是基于 generator 函数描述异步流程，由中间件 middleware 解释执行这些表述，从而把副作用逻辑从组件和 reducer 中抽离出来

> 业务逻辑通过 yield 来声明要做什么，middleware 负责没事并执行

常见的 Effect 有

#### call(fn,...args)

立刻调用一个函数

#### put(action)

派发 action，包括 type 和 preload，给到 reducer

#### select(selector)

从 state 中获取某个状态

#### fork(saga)

启动非阻塞任务

#### cancel(task)

取消任务

#### all([...effects])

#### take(actionType)

等待某个 action

#### takeEvery(actionType, saga)

每次监听到 ActionType 都派发

#### takeLatest(actionType, saga)

下面是 Redux 和 Redux-Saga 面试最高频的十道题。

## 1. Redux 的核心原则是什么？

Redux 有三个核心原则：

1. **单一数据源**：应用状态存储在一个 Store 中。
2. **状态只读**：不能直接修改状态，只能通过 dispatch action 描述变化。
3. **使用纯函数修改状态**：Reducer 根据旧状态和 action 计算新状态。

```text
View → dispatch(action) → reducer → new state → View
```

---

## 2. Redux 的完整数据流是什么？

Redux 使用单向数据流：

```text
用户操作
→ dispatch action
→ middleware 处理
→ reducer 计算新状态
→ Store 保存状态
→ 订阅者收到通知
→ 页面重新渲染
```

Action 描述“发生了什么”：

```ts
dispatch({
  type: "ADD_FLOOR",
  payload: { id: "product-floor" }
});
```

Reducer 负责同步计算新状态。

---

## 3. 为什么 Reducer 必须是纯函数？

纯函数要求：

```text
相同输入得到相同输出
不修改外部变量
不产生接口请求、定时器等副作用
不直接修改原 state
```

Redux 依靠新旧对象引用判断状态是否变化。如果直接修改原状态，可能导致组件无法重新渲染，也会影响调试、状态回放和测试。

错误写法：

```ts
state.count++;
return state;
```

正确写法：

```ts
return {
  ...state,
  count: state.count + 1
};
```

---

## 4. Redux 为什么需要中间件？

Redux 原生 `dispatch` 只能处理普通对象 action：

```ts
dispatch({ type: "QUERY_DATA" });
```

中间件位于 dispatch 和 reducer 之间，可以扩展 dispatch 行为：

```text
dispatch
→ middleware
→ reducer
```

常见用途：

- 处理异步请求；
- 日志记录；
- 错误上报；
- 权限校验；
- 修改或拦截 action。

Redux-Saga 就是一种处理异步副作用的中间件。

---

## 5. Redux-Saga 是什么？为什么使用它？

Redux-Saga 是基于 Generator 的 Redux 副作用管理中间件。

它把接口请求、复杂异步流程和业务编排从组件中抽离出来：

```text
组件 dispatch action
→ Saga 监听 action
→ Saga 请求接口、读取状态、派发新 action
→ Reducer 更新状态
```

适合：

- 多步骤异步流程；
- 任务取消；
- 并发控制；
- 超时处理；
- 多个 action 联动；
- 复杂业务编排。

Tower 中将添加、删除、移动楼层等逻辑放入 Saga，使人工操作和 AI 指令能够复用同一套业务流程。

---

## 6. Saga 中常见 Effect 有哪些？

### `take`

等待指定 action：

```ts
const action = yield take("ADD_FLOOR");
```

### `put`

派发 action，类似 `dispatch`：

```ts
yield put({
  type: "ADD_FLOOR_SUCCESS",
  payload: data
});
```

### `call`

调用函数并等待完成：

```ts
const result = yield call(queryPageInfo, params);
```

推荐使用 `call` 而不是直接调用，方便测试和统一处理。

### `select`

读取 Redux 状态：

```ts
const currentFloor = yield select(selectCurrentFloor);
```

### `fork`

启动非阻塞任务：

```ts
const task = yield fork(loadData);
```

### `cancel`

取消任务：

```ts
yield cancel(task);
```

### `all`

并行执行多个任务：

```ts
const [page, auth] = yield all([
  call(queryPage),
  call(queryAuth)
]);
```

### `race`

多个任务竞争，只保留最先完成的结果：

```ts
const { result, timeout } = yield race({
  result: call(requestApi),
  timeout: delay(10000)
});
```

---

## 7. `call` 和 `fork` 有什么区别？

`call` 是阻塞调用：

```ts
const result = yield call(queryData);
yield put({ type: "NEXT_STEP" });
```

只有 `queryData` 完成后，才执行下一步。

`fork` 是非阻塞调用：

```ts
const task = yield fork(queryData);
yield put({ type: "NEXT_STEP" });
```

`queryData` 启动后，主 Saga 立即继续执行。

区别：

```text
call：阻塞、适合有先后依赖的流程
fork：非阻塞、适合后台任务和并行流程
```

`fork` 会返回 Task，可以配合 `cancel`、`join` 使用。

---

## 8. `takeEvery`、`takeLatest`、`takeLeading` 有什么区别？

### `takeEvery`

每个 action 都执行：

```ts
yield takeEvery("ADD_FLOOR", addFloorSaga);
```

适合不能丢失的操作，但可能并发修改相同状态。

### `takeLatest`

只保留最新任务，取消之前尚未完成的任务：

```ts
yield takeLatest("SEARCH", searchSaga);
```

适合搜索、筛选、查询。

### `takeLeading`

执行第一个任务，完成前忽略后续 action：

```ts
yield takeLeading("PUBLISH", publishSaga);
```

适合防止重复提交。

选择原则：

```text
每次都要执行 → takeEvery
只关心最新结果 → takeLatest
只允许执行一次 → takeLeading
```

---

## 9. Redux-Saga 如何处理错误、取消和超时？

### 错误处理

使用 `try/catch`：

```ts
function* querySaga() {
  try {
    const data = yield call(queryApi);
    yield put({ type: "QUERY_SUCCESS", payload: data });
  } catch (error) {
    yield put({ type: "QUERY_FAILURE", payload: error });
  }
}
```

### 任务取消

```ts
const task = yield fork(querySaga);
yield take("CANCEL_QUERY");
yield cancel(task);
```

被取消任务可以在 `finally` 中使用 `cancelled()` 判断：

```ts
finally {
  if (yield cancelled()) {
    yield put({ type: "QUERY_CANCELLED" });
  }
}
```

### 超时处理

```ts
const { result, timeout } = yield race({
  result: call(queryApi),
  timeout: delay(10000)
});

if (timeout) {
  yield put({ type: "QUERY_TIMEOUT" });
}
```

---

## 10. Redux-Saga 和 Redux-Thunk 有什么区别？

Redux-Thunk 允许 dispatch 一个函数：

```ts
dispatch(async (dispatch, getState) => {
  const data = await queryApi();
  dispatch({ type: "QUERY_SUCCESS", payload: data });
});
```

Redux-Saga 使用 Generator 描述副作用：

```ts
function* querySaga() {
  const data = yield call(queryApi);
  yield put({ type: "QUERY_SUCCESS", payload: data });
}
```

主要区别：

| 对比项       | Redux-Thunk      | Redux-Saga         |
| ------------ | ---------------- | ------------------ |
| 学习成本     | 较低             | 较高               |
| 实现方式     | Promise / async  | Generator / Effect |
| 复杂流程编排 | 一般             | 较强               |
| 并发与取消   | 手动处理         | 内置支持           |
| 测试         | 通常需要执行函数 | 可逐步测试 Effect  |
| 适用场景     | 简单异步请求     | 复杂业务流程       |

面试总结：

> Thunk 更轻量，适合简单异步逻辑；Saga 更适合包含并发、取消、超时、多步骤编排的复杂业务。Tower 的楼层操作存在大量状态读取、异步调用和业务联动，因此使用 Saga 承载业务流程更合适。
Ï