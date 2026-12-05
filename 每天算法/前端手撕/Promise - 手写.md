```js
function resolvePromise(promise2, x, resolve, reject) {
    // ===== 情况 1：循环引用检测 =====
    if (promise2 === x) {
        reject(new TypeError("类型错误"));
        return;
    }

    // ===== 情况 2：x 是 MyPromise 实例 =====
    if (x instanceof MyPromise) {
        x.then(
            (value) => {
                resolvePromise(promise2, value, resolve, reject);
            },
            reject
        );
        return;
    }

    // ===== 情况 3：x 是 thenable（对象或函数，且有 then 方法） =====
    if (
	    x !== null && 
	    (typeof x === "object" || typeof x === "function")
	) {
        let called = false;

        try {
            const then = x.then;
            if (typeof then === "function") {
                then.call(
                    x, 
                    // onFulfilled：x 的异步操作成功
                    (value) => {
                        if (called) return;  // 已有结果，忽略后续调用
                        called = true;
                        // 拿到 value 后，继续递归解析
                        // 因为 value 可能又是一个 thenable
                        resolvePromise(promise2, value, resolve, reject);
                    },
                    // onRejected：x 的异步操作失败
                    (reason) => {
                        if (called) return;  // 已有结果，忽略后续调用
                        called = true;
                        reject(reason);
                    }
                );
            } else {
                // then 不是函数，说明 x 就是个普通对象，直接 resolve
                // 比如 { then: "hello" } —— then 是字符串不是函数
                resolve(x);
            }
        } catch (error) {
            // 规范 2.3.3.3.4：如果取 then 或调用 then 时抛异常
            //   1. 如果前面已经 resolve/reject 过了，吞掉异常
            //   2. 否则 reject 这次异常
            if (called) return;
            called = true;
            reject(error);
        }
        return;
    }

    // ===== 情况 4：x 是普通值 =====
    resolve(x);
}

class MyPromise {
	constructor(executor) {
		this.state = "pending";
		this.value = undefined;
		this.reason = undefined;
		this.onFulfilledCallbacks = [];
		this.onRejectedCallbacks = [];

		const resolve = (value) => {
			if (this.state !== "pending") return;

			queueMicrotask(() => {
				if (this.state !== "pending") return;
				this.state = "fulfilled";
				this.value = value;
				this.onFulfilledCallbacks.forEach((fn) => fn());
			});
		};

		const reject = (reason) => {
			if (this.state !== "pending") return;

			queueMicrotask(() => {
				if (this.state !== "pending") return;
				this.state = "rejected";
				this.reason = reason;
				this.onRejectedCallbacks.forEach((fn) => fn());
			});
		};

		try {
			executor(resolve, reject);
		} catch (err) {
			reject(err);
		}
	}

	then(onFulfilled, onRejected) {
		onFulfilled =
			typeof onFulfilled === "function" 
				? onFulfilled 
				: (value) => value;

		onRejected =
			typeof onRejected === "function"
				? onRejected
				: (reason) => {
						throw reason;
				  };

		const Promise2 = new MyPromise((resolve, reject) => {
			const fulfilledTask = () => {
				try {
					const x = onFulfilled(this.value);
					resolvePromise(promise2, x, resolve, reject);
				} catch (err) {
					reject(err);
				}
			};

			const rejectedTask = () => {
				try {
					const x = onRejected(this.reason);
					resolvePromise(promise2, x, resolve, reject);
				} catch (err) {
					reject(err);
				}
			};

			if (this.state === "fulfilled") {
				queueMicrotask(fulfilledTask);
			} else if (this.state === "rejected") {
				queueMicrotask(rejectedTask);
			} else {
				this.onFulfilledCallbacks.push(fulfilledTask);
				this.onRejectedCallbacks.push(rejectedTask);
			}
		});
		
		return Promise2
	}

	catch(onRejected) {
		return this.then(undefined, onRejected);
	}
}
```
