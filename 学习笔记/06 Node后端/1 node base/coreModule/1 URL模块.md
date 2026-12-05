
```js
 const apiUrl = new URL("https://api.acedevhub.com/users?page=2&limit=10&sort=latest");

console.log(
	apiUrl.href,
	apiUrl.protocol,
	apiUrl.hostname,
	apiUrl.pathname,
	apiUrl.search,
);

// href: https://api.acedevhub.com/users?page=2&limit=10&sort=latest 
// protocol: https: 
// hostname: api.acedevhub.com 
// pathname: /users 
// search: ?page=2&limit=10&sort=latest

```

### apiUrl.searchParams.get



```js
const page = apiUrl.searchParams.get("page");
const limit = apiUrl.searchParams.get("limit");
const sort = apiUrl.searchParams.get("sort");

console.log(page, limit, sort); // 2 10 latest

```

### apiUrl.searchParams.set

```js
apiUrl.searchParams.set("page", "10");
apiUrl.searchParams.set("limit", "20");

console.log(apiUrl.href);
// https://api.acedevhub.com/users?page=10&limit=20&sort=latest
```


```js
const queryParams = new URLSearchParams({
	search: "node js",
	page: "1",
	limit: "5",
});

console.log(queryParams.toString());
// search=node+js&page=1&limit=5

```