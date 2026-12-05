## LCP 耗时分段

备注: 本地模拟TP90（CPU：4倍降速， 网络：高速4G，禁用缓存）

**初始版本**

![](https://apijoyspace.jd.com/v1/files/gQTbCTVoHap1s9PRzXCv/link)

**716上线版本**

![](https://apijoyspace.jd.com/v1/files/MFghwbp3fitw64jsMxDG/link)

## badcase分析（LCP大于1.8秒）

**1.周六（7.19）原始数据分析**

周六共上报1074条数据，LCP大于1800ms的数据有185条，其中179条为商家、8条为内部员工，有120条通过京麦客户端（JM_PC）进行访问

结论：LCP TP90的用户基本为商家，且多数使用京麦内置浏览器进行访问；