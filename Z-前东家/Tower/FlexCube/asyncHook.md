
🤝 铁汁，欢迎使用 asyncHook，在这里权利和义务并行
您可以享受
1. 可以通过 this 拿到 reducer 中的 state 数据
2. 可以写通过/异步逻辑
3. hooks 相互调用，彩蛋准备中，敬请期待...
同时，您需要遵守
4. 请勿使用 箭头函数
5. 请返回全量最新 reducer 的 state 数据


`createContext` 解决的是组件树里的共享数据传递；这里要解决的是异步业务函数在同一次执行里共享「state + callHooks」并绑定 `this`。用 `apply` 是直接手段


```js  
import { useCallback, useReducer } from 'react'

type HookFunc<T> = (param1?: any, param2?: any, param3?: any, param4?: any) => Promise<T>


interface HooksContext<T> {
	state: T
	callHooks: (fn: HookFunc<T>, argArray: any) => Promise<T>
}

const RESET = 'RESET'

function reducer(state, { type, payload }) {
		switch (type) {
			case RESET:
				return { ...payload }
			default:
				return state
	}
}

const hooks = <T>(asyncHooksObject) => {
	const [state, dispatch] = useReducer(reducer, {})
	const useHooksContextualize = (fn) => {
		const update = (nextState) => {
			dispatch({
				type: RESET,
				payload: nextState,
			})
		}
		const getReducerContext = () => {
			const hooksContext: HooksContext<T> = {
				state,
				callHooks: async function (fn, argArray) {
					return fn.apply(hooksContext, argArray || [])
				},
			}
			return hooksContext
		}
		const asyncHook = async (...args) => {
			const ctx = getReducerContext()
			const nextState = await fn.apply(ctx, args)
			update(nextState)
		}
		return asyncHook
	}
	const contextualizeAsyncHooks = {}
	Object.keys(asyncHooksObject).forEach((hooksKey) => {
		contextualizeAsyncHooks[hooksKey] = useCallback(
			useHooksContextualize(asyncHooksObject[hooksKey]),
			[useHooksContextualize]
		)
	})
	return [state, contextualizeAsyncHooks]
}

export default hooks
```