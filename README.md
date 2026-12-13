# 颐和缘数字人服务

应用从 `start_batch_server.py` 进入。对外提供网页、数字人和小程序接口，订票服务由网关按需启动。仓库同时含有演示代码和第三方模型实现。

## 维护入口

| 功能 | 位置 | 职责 |
| --- | --- | --- |
| 配置 | `project_config.py`、`digital_human/config.py` | 私密配置读取、模型及运行参数 |
| 网关 | `live_talking_server/app.py`、`miniapp_gateway.py` | HTTP 路由、账户和业务接口 |
| 存储与检索 | `gateway_state.py`、`stations.py` | 单进程 JSON 持久化、离线站点表 |
| 网页 | `live_talking_server/web/`、`public_assets.py` | 页面、静态资源白名单 |
| 订票 | `live_talking_server/web/backend/src/`、`booking_process.py` | TypeScript 源码、Node 子进程生命周期 |
| 数字人 | `batch_pipeline.py`、`ttsreal.py`、`digital_human/` | 语音、视频、情绪和舌诊适配 |
| 心理问答 | `Psychology_Rag/` | 独立 API、模型、检索和测试 |
| 语音与视频推理 | `SenseVoice/`、`FasterLivePortrait/` | 第三方模型实现，按各自说明准备资源 |
| 舌诊 | `tongue_diagnosis/` | 独立入口及相关配置 |
| 运维 | `scripts/`、`deploy/systemd/` | 当前主服务脚本和历史服务模板 |

表内未带目录的 Python 网关模块均位于 `live_talking_server/`。

## 配置与密钥轮换

程序优先读取进程环境变量，其次读取 `~/.config/yiheyuan/service.env`。设置 `YIHEYUAN_ENV_FILE` 可指定其他私有文件。显式空环境变量会覆盖文件值。文件按行填写 `NAME=value`，整行注释以 `#` 开头，不执行 shell，也不做变量展开。不要把真实配置放在仓库里。

在新机器上，从仓库根目录执行以下命令创建空模板。已有配置时请直接编辑，勿覆盖。

```bash
install -d -m 700 "$HOME/.config/yiheyuan"
cfg="$HOME/.config/yiheyuan/service.env"
test -e "$cfg" || install -m 600 .env.example "$cfg"
chmod 600 "$cfg"
```

| 配置 | 用途 |
| --- | --- |
| `DASHSCOPE_API_KEY` | 数字人、RAG 和可选的留言回复 |
| `BAIDU_MAP_AK`、`BAIDU_BROWSER_AK` | 地图配置，服务端使用前者，后者保留兼容 |
| `TONGUE_SECRET_KEY` | 舌诊令牌签名，轮换后原令牌需要重新登录 |
| `TENCENT_*`、`DOUBAO_*`、`AZURE_*` | 按选择的语音服务配置，详见模板 |
| `START_BOOKING_BACKEND`、`NODE_BIN` | 默认启动本地订票服务，指定 Node 20+ 可执行路径。独立部署时设为 0 并配置 `TICKET_BACKEND_URL` |
| `FAMILY_CHAT_ENABLED` | 默认关闭。设为 1 后启用需要登录的同源留言接口 |

旧密钥曾出现在源码、文档或静态脚本里。先在供应商后台生成替代密钥，更新私有文件，重启使用它的服务并验证，再撤销旧密钥。检查历史提交、发布包、浏览器缓存和已有克隆。取消 Git 跟踪不能撤销已泄露的凭据。

frp 使用原生的 `frp_0.62.1_linux_amd64/frpc.toml`。请保留权限 0600，模板见同目录 `frpc.example.toml`。轮换令牌需要同步更新两端，并安排连接切换时间。

## 启动与验证

当前服务器使用 `portrait` 环境。默认建议先绑定回环地址，再通过已配置的网关访问。使用下列方式之一启动，避免重复占用端口。

```bash
cd /root/autodl-tmp
PY=/root/miniconda3/envs/portrait/bin/python
"$PY" start_batch_server.py --host 127.0.0.1 --port 8010
```

- 也可用 `bash scripts/start_batch_server_screen.sh` 管理 screen 会话。脚本会替换同名会话，停止命令为 `bash scripts/stop_batch_server_screen.sh`。使用外部看门狗时先确认其重启策略。
- 主服务健康检查为 `GET /api/v1/health`。网关默认使用本地 3101 端口的订票服务，子进程日志写入 `logs/booking.log`。
- 从干净仓库部署时，在 `live_talking_server/web/backend` 下用 Node 20+ 运行 `npm ci` 和 `npm run build`。日常修改 `src/`，保留锁文件，按需重新构建 `dist/`。
- 模型、人物素材、站点数据、运行数据和私密配置需单独准备。历史 systemd 模板中的 `/path/to/` 路径和旧服务名不能直接使用。模板变更不会自动更新正在运行的进程。
- 可选留言脚本不在现有门户页面自动加载。接入时由宿主页实现 `window.YINLINGTONG_FAMILY_CHAT.getSessionToken()`，返回当前用户的短期登录令牌。浏览器只向同源 `POST /api/v1/family/reply` 提交消息列表，第三方凭据只由后端读取。

## 离线检查

在仓库根目录、已准备依赖和 RAG 测试数据的环境中执行。RAG 的付费联网测试另行显式启用。

```bash
PY=/root/miniconda3/envs/portrait/bin/python
"$PY" -B -m unittest discover -s tests -v
(cd Psychology_Rag && "$PY" -B tests/test_unit.py)
"$PY" -B tools/check_secrets.py
"$PY" -B tools/check_secrets.py --staged
(cd live_talking_server/web/backend && /usr/local/node/bin/node node_modules/typescript/bin/tsc --noEmit)
```

密钥检查只报告疑似位置，不显示值。检查范围是当前源码或待提交的文件，跳过被忽略的本地配置、第三方依赖、二进制和大文件。它不扫描 Git 历史。

## 演示边界

- **找回密码会直接返回演示验证码**，仅适用于隔离演示。接入真实账户前应关闭该行为，改用独立验证渠道，并加入重试次数和频率限制。
- 账户状态保存在 `runtime_data/miniapp_gateway_state.json`，由进程内锁和原子替换保护。请保持单进程写入。遇到损坏文件时保留原文件并从备份恢复，不要自动清空。
- 生产部署前需另行检查跨域来源、订票后端网络边界、数据留存和日志访问权限。不要直接对公网暴露后端开发端口。
