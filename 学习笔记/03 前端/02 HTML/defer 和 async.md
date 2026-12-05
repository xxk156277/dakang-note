
###  区别？

defer跟async两者都是异步下载脚本，在下载期间不会阻塞浏览器的HTML解析

Async在下载完成后会立刻执行，执行期间会阻塞浏览器进行HTML解析，而且执行的顺序是以下载完成为主。

Defer是在下载完成后，等待浏览器解析完HTML之后，DOMContentLoaded之前，再进行执行。多个defer脚本是按照它们在HTML中出现的顺序进行执行。