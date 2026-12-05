
元素操作
1. 新增
2. 复制
3. 删除
4. 隐藏
5. 移动
6. 后移一层
7. 前移一层
8. 编辑名称
9. 查询一级元素库
10. 选中元素
11. 通过唯一ID选中元素
12. 更新/创建元素样式
13. 更新元素配置

初始化
设置根元素Type：canvas_root_type

自定义元素

统一露出API
1. init：初始化方法
2. Preview：预览组件，一般是<FlexCubeH5ForPC {...compProps} />
3. beforeSave：保存前回调方法
4. dragConfig：拖拽方法
5. type：类型定义

以上如果没有，就采用默认Init逻辑

```
export default{
	init,
	Preview, 
	beforeSave,
	dragConfig,
	type
}
```