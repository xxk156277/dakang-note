### TS如何扩展window的类型声明？

.d.ts 声明文件里扩展全局 Window 接口，比如新建 global.d.ts
```ts
declare global {
  interface Window {
    myCustomValue: string;
  }
}
```