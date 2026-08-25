// index.js
const STORAGE_KEY = "todos";

Page({
  data: {
    // 待办列表
    todoList: [],
    // 已获得积分（已完成事项积分之和）
    earnedPoints: 0,
    // 待获得积分（未完成事项积分之和）
    pendingPoints: 0,
    // 编辑弹窗显示状态
    showEditor: false,
    // 当前编辑的事项 id，null 表示新建
    editingId: null,
    // 弹窗标题输入值
    editorTitle: "",
    // 弹窗积分输入值
    editorPoints: "1",
    // 弹窗居中上移偏移量（px），键盘弹起时上移以避开遮挡
    modalOffset: 0,
    // 当前查看模式：false=待办列表 / true=已完成列表
    showCompleted: false,
    // 已完成事项数量
    completedCount: 0,
    // 待办事项数量（未完成）
    pendingCount: 0,
  },

  onLoad() {
    this.loadTodos();
    // 注册全局键盘高度监听：适配键盘收起/弹出/候选栏变化等所有场景
    this._keyboardListener = (res) => {
      if (!this.data.showEditor) return;
      // 居中弹窗：上移约键盘高度的一半（既躲开底部键盘，又不会飞太高）
      const offset = res.height > 0 ? -Math.floor(res.height * 0.5) : 0;
      this.setData({ modalOffset: offset });
    };
    wx.onKeyboardHeightChange(this._keyboardListener);
  },

  onUnload() {
    // 移除全局键盘监听，避免内存泄漏
    if (this._keyboardListener) {
      wx.offKeyboardHeightChange(this._keyboardListener);
    }
  },

  onShow() {
    this.loadTodos();
  },

  // 从本地存储加载待办列表
  loadTodos() {
    const list = wx.getStorageSync(STORAGE_KEY) || [];
    this.setData({ todoList: list });
    this.refreshPoints(list);
  },

  // 持久化待办列表到本地存储
  saveTodos(list) {
    wx.setStorageSync(STORAGE_KEY, list);
    this.refreshPoints(list);
  },

  // 刷新积分统计和数量统计
  refreshPoints(list) {
    let earnedPoints = 0;
    let pendingPoints = 0;
    let completedCount = 0;
    let pendingCount = 0;
    list.forEach((item) => {
      if (item.completed) {
        earnedPoints += item.points;
        completedCount += 1;
      } else {
        pendingPoints += item.points;
        pendingCount += 1;
      }
    });
    this.setData({ earnedPoints, pendingPoints, completedCount, pendingCount });
  },

  // 切换查看模式：待办 <-> 已完成
  onToggleCompletedView() {
    const next = !this.data.showCompleted;
    this.setData({ showCompleted: next });
  },

  // 打开新建弹窗
  onCreateTodo() {
    this.setData({
      showEditor: true,
      editingId: null,
      editorTitle: "",
      editorPoints: "1",
    });
  },

  // 打开编辑弹窗
  onEditTodo(e) {
    const id = e.currentTarget.dataset.id;
    const todo = this.data.todoList.find((item) => item.id === id);
    if (!todo) return;
    this.setData({
      showEditor: true,
      editingId: id,
      editorTitle: todo.title,
      editorPoints: String(todo.points),
    });
  },

  // 弹窗标题输入
  onTitleInput(e) {
    this.setData({ editorTitle: e.detail.value });
  },

  // 弹窗积分输入
  onPointsInput(e) {
    this.setData({ editorPoints: e.detail.value });
  },

  // 关闭弹窗
  onCloseEditor() {
    this.setData({ showEditor: false, modalOffset: 0 });
  },

  // 阻止弹窗内容区域点击事件冒泡
  onStopPropagation() {},

  // 保存待办（新建或编辑）
  onSaveTodo() {
    const title = this.data.editorTitle.trim();
    if (!title) {
      wx.showToast({ title: "请输入待办内容", icon: "none" });
      return;
    }
    const points = parseInt(this.data.editorPoints, 10);
    if (isNaN(points) || points < 1) {
      wx.showToast({ title: "积分需为正整数", icon: "none" });
      return;
    }

    const list = this.data.todoList.slice();
    if (this.data.editingId) {
      // 编辑已有事项
      const index = list.findIndex((item) => item.id === this.data.editingId);
      if (index !== -1) {
        list[index] = { ...list[index], title, points };
      }
    } else {
      // 新建事项
      list.push({
        id: Date.now() + "_" + Math.floor(Math.random() * 1000),
        title,
        points,
        completed: false,
        createTime: Date.now(),
      });
    }

    this.setData({ todoList: list, showEditor: false, modalOffset: 0 });
    this.saveTodos(list);
    wx.showToast({
      title: this.data.editingId ? "已更新" : "已创建",
      icon: "success",
    });
  },

  // 切换完成状态
  onToggleComplete(e) {
    const id = e.currentTarget.dataset.id;
    const list = this.data.todoList.map((item) => {
      if (item.id === id) {
        return { ...item, completed: !item.completed };
      }
      return item;
    });
    this.setData({ todoList: list });
    this.saveTodos(list);
  },

  // 删除待办
  onDeleteTodo(e) {
    const id = e.currentTarget.dataset.id;
    const todo = this.data.todoList.find((item) => item.id === id);
    wx.showModal({
      title: "删除待办",
      content: `确定删除「${todo ? todo.title : ""}」吗？`,
      confirmColor: "#e54545",
      success: (res) => {
        if (res.confirm) {
          const list = this.data.todoList.filter((item) => item.id !== id);
          this.setData({ todoList: list });
          this.saveTodos(list);
          wx.showToast({ title: "已删除", icon: "none" });
        }
      },
    });
  },
});
