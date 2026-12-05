import "./style.css";

const routes = {
  "/": {
    title: "完整部署链路",
    description: "这张页面已经经过 Vite 构建、Docker 封装，并由 Nginx 返回。",
  },
  "/about": {
    title: "SPA 深层路由验证",
    description: "直接刷新本页仍返回 200，说明 Nginx 已回退到 index.html。",
  },
};

// 根据浏览器真实路径渲染页面，用最少代码展示 History 路由。
function render() {
  const route = routes[window.location.pathname] ?? {
    title: "前端路由未定义",
    description: "Nginx 已返回 index.html，但示例前端没有配置这个页面。",
  };

  document.querySelector("#app").innerHTML = `
    <main>
      <p class="eyebrow">FRONTEND DELIVERY DEMO</p>
      <h1>${route.title}</h1>
      <p>${route.description}</p>
      <ol>
        <li><strong>源码阶段：</strong>浏览器不能直接运行项目工程。</li>
        <li><strong>构建阶段：</strong>Node 与 Vite 生成 dist。</li>
        <li><strong>运行阶段：</strong>Nginx 返回静态文件，浏览器执行代码。</li>
      </ol>
      <nav>
        <a href="/" data-link>首页</a>
        <a href="/about" data-link>SPA 路由页</a>
      </nav>
      <p class="path">当前路径：<code>${window.location.pathname}</code></p>
    </main>
  `;
}

// 拦截站内链接，演示前端路由不刷新页面的跳转。
document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-link]");
  if (!link) return;
  event.preventDefault();
  window.history.pushState({}, "", link.getAttribute("href"));
  render();
});

// 浏览器前进或后退时重新渲染。
window.addEventListener("popstate", render);
render();
