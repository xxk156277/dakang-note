---
tags:
  - React
  - 不可变数据
  - Immer
---
### 核心原理一句话

用 **Proxy（ES6）** 对原数据做代理，所有对 `draft` 的修改全部记录**变更路径**；执行完草稿函数后，基于变更路径**克隆修改分支**，未改动的层级复用原对象，实现结构共享。

> 低版本兼容用 Object.defineProperty 降级，现代环境全是 Proxy。

### 三大核心步骤

1. **创建代理草稿 draft**

   给传入的 state 套一层 Proxy，拦截 get/set/deleteProperty 操作。
   - 读取 `draft.xxx`：标记这条路径被访问，返回代理子对象；
   - 赋值 `draft.xxx = 123`：不直接改原对象，存入「变更记录」。

2. **执行用户传入的草稿函数**

   把代理 draft 丢给回调，你写的所有增删改操作都会被 Proxy 捕获，不会污染原始 state。

3. **基于变更生成全新不可变对象**

   遍历变更记录，沿着修改路径逐层浅拷贝对象/数组；没改动的节点**直接复用原引用**（结构共享，性能高），最终返回全新 state。

### 极简模拟源码（只保留核心逻辑，几百行浓缩到 20 行示意）

```js
function produce(baseState, recipe) {
    // 1. 创建代理草稿
    const draft = createProxy(baseState);
    // 2. 执行用户逻辑，所有修改被Proxy捕获存到patch变更表
    recipe(draft);
    // 3. 根据变更补丁，生成新state，未修改节点复用原数据
    return generateNewState(baseState, draft.patches);
}

// Proxy 拦截核心
function createProxy(target) {
    const patches = []; // 存储所有修改记录：路径、类型、新值
    const proxy = new Proxy(target, {
        set(target, key, value) {
            // 不修改原target，只记录路径和新值
            patches.push({ path: [key], type: "set", value });
            return true;
        },
        deleteProperty(target, key) {
            patches.push({ path: [key], type: "delete" });
            return true;
        },
        get(target, key) {
            // 嵌套对象继续返回子Proxy，记录深层路径
            const val = Reflect.get(target, key);
            if (typeof val === "object" && val !== null) {
                return createProxy(val);
            }
            return val;
        }
    });
    proxy.patches = patches;
    return proxy;
}

// 根据补丁生成不可变新数据，递归拷贝修改分支
function generateNewState(base, patches) {
    let next = { ...base }; // 仅拷贝根节点
    for (const patch of patches) {
        let parent = next;
        // 逐层往下找路径，中途节点全部浅拷贝
        for (let i = 0; i < patch.path.length - 1; i++) {
            const k = patch.path[i];
            parent[k] = { ...parent[k] };
            parent = parent[k];
        }
        const lastKey = patch.path.at(-1);
        if (patch.type === "set") parent[lastKey] = patch.value;
        if (patch.type === "delete") delete parent[lastKey];
    }
    return next;
}
```

### 关键底层细节（面试高频提问）

#### 1. 结构共享是什么？

只拷贝**发生修改的整条链路**，其余完全复用原引用。

示例：

```js
const base = { a: { b: 1 }, c: 99 };
const next = produce(base, d => d.a.b = 2);
console.log(next.c === base.c); // true  未修改，复用原对象
console.log(next.a === base.a); // false 修改分支，新建对象
```

#### 2. 为什么不能异步操作 draft？

Proxy 仅在 `recipe` 同步执行期间生效，函数执行完毕后代理销毁，异步里操作 draft 无法捕获变更，会报错或失效。

#### 3. 为什么不用深拷贝？

深拷贝会完整复制整个大对象，性能差；Immer 是**惰性拷贝**，只有被修改的节点才复制，大数据场景优势巨大。

#### 4. 两种构建模式

- 自动模式：直接修改 draft，收集 patches 自动生成新数据；
- 手动 return：草稿内 return 一个全新值，直接作为返回结果，不走补丁生成逻辑。

### 一句话总结底层（面试口述标准答案）

> produce 通过 Proxy 代理原始数据生成草稿对象，拦截所有读写操作并记录变更路径；执行完用户修改逻辑后，根据变更路径逐层浅拷贝受影响节点，未改动部分复用原有引用，最终产出不可变的全新状态，兼顾简洁写法与性能。
