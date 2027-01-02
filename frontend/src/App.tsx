import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  isTaskPriority,
  json,
  request,
  RequestError,
  type Task,
  type TaskPriority,
} from "./api";

interface User {
  userId: string;
  username: string;
}
type TaskSort = "asc" | "desc";

const codePointLength = (value: string) => Array.from(value.trim()).length;
const maxAttachmentSize = 5 * 1024 * 1024;
const allowedAttachmentContentTypes = new Set([
  "image/png",
  "image/jpeg",
  "application/pdf",
  "text/plain",
]);

const messageFor = (error: unknown): string =>
  error instanceof Error ? error.message : "予期しないエラーが発生しました。";

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [activePriority, setActivePriority] = useState<TaskPriority | "all">("all");
  const [activeSort, setActiveSort] = useState<TaskSort>("desc");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState<TaskPriority>("medium");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadTasks = useCallback(async (
    query: string,
    selectedPriority: TaskPriority | "all" = "all",
    selectedSort: TaskSort = "desc",
  ) => {
    const params = new URLSearchParams();
    if (query) params.set("search", query);
    if (selectedPriority !== "all") params.set("priority", selectedPriority);
    params.set("sort", selectedSort);
    const result = await request<{ items: Task[] }>(`/api/tasks?${params}`);
    setTasks(result.items);
    return result.items;
  }, []);
  const pendingTaskIds = tasks
    .filter((task) => task.eventStatus === "pending" || task.eventStatus === "retrying")
    .map((task) => task.taskId)
    .join(",");

  useEffect(() => {
    request<User>("/api/auth/me")
      .then((currentUser) => {
        setUser(currentUser);
        return loadTasks("", "all", "desc");
      })
      .catch((sessionError: unknown) => {
        if (!(sessionError instanceof RequestError && sessionError.status === 401)) {
          setError(messageFor(sessionError));
        }
      })
      .finally(() => setCheckingSession(false));
  }, [loadTasks]);

  useEffect(() => {
    if (!user || !pendingTaskIds) return;
    let active = true;
    let attempts = 0;
    let timeout: number | undefined;
    const poll = async () => {
      if (!active || attempts >= 60) return;
      attempts += 1;
      try {
        const latest = await loadTasks(activeSearch, activePriority, activeSort);
        if (
          active &&
          latest.some((task) => task.eventStatus === "pending" || task.eventStatus === "retrying")
        ) {
          timeout = window.setTimeout(poll, 500);
        }
      } catch (pollError) {
        if (active) setError(messageFor(pollError));
      }
    };

    timeout = window.setTimeout(poll, 500);
    return () => {
      active = false;
      if (timeout !== undefined) window.clearTimeout(timeout);
    };
  }, [activePriority, activeSearch, activeSort, loadTasks, pendingTaskIds, user]);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await request<void>("/api/auth/login", json("POST", { username, password }));
      const currentUser = await request<User>("/api/auth/me");
      setUser(currentUser);
      setPassword("");
      await loadTasks("", "all", activeSort);
    } catch (loginError) {
      setError(messageFor(loginError));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setError("");
    try {
      await request<void>("/api/auth/logout", json("POST"));
      setUser(null);
      setTasks([]);
      setActiveSearch("");
      setActivePriority("all");
      setActiveSort("desc");
    } catch (logoutError) {
      setError(messageFor(logoutError));
    }
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    const validationErrors = [];
    if (codePointLength(title) < 1 || codePointLength(title) > 120) {
      validationErrors.push("タイトルは1〜120文字で入力してください。");
    }
    if (Array.from(description).length > 2000) {
      validationErrors.push("説明は2,000文字以内で入力してください。");
    }
    if (validationErrors.length > 0) {
      setError(validationErrors.join(" "));
      return;
    }
    setLoading(true);
    try {
      await request<Task>("/api/tasks", json("POST", { title, description, priority }));
      setTitle("");
      setDescription("");
      setPriority("medium");
      await loadTasks(activeSearch, activePriority, activeSort);
    } catch (createError) {
      setError(messageFor(createError));
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (task: Task) => {
    setEditingId(task.taskId);
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditPriority(task.priority);
  };

  const handleEdit = async (event: FormEvent, taskId: string) => {
    event.preventDefault();
    setError("");
    if (codePointLength(editTitle) < 1 || codePointLength(editTitle) > 120) {
      setError("タイトルは1〜120文字で入力してください。");
      return;
    }
    if (Array.from(editDescription).length > 2000) {
      setError("説明は2,000文字以内で入力してください。");
      return;
    }
    setLoading(true);
    try {
      await request<Task>(
        `/api/tasks/${taskId}`,
        json("PATCH", {
          title: editTitle,
          description: editDescription,
          priority: editPriority,
        }),
      );
      setEditingId(null);
      await loadTasks(activeSearch, activePriority, activeSort);
    } catch (editError) {
      setError(messageFor(editError));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (task: Task) => {
    if (!window.confirm(`「${task.title}」を削除しますか？`)) return;
    setError("");
    try {
      await request<void>(`/api/tasks/${task.taskId}`, { method: "DELETE" });
      await loadTasks(activeSearch, activePriority, activeSort);
    } catch (deleteError) {
      setError(messageFor(deleteError));
    }
  };

  const handleSearch = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    const query = search.trim();
    try {
      await loadTasks(query, activePriority, activeSort);
      setActiveSearch(query);
    } catch (searchError) {
      setError(messageFor(searchError));
    }
  };

  const handlePriorityChange = async (value: string) => {
    const nextPriority = value === "all" ? "all" : isTaskPriority(value) ? value : null;
    if (nextPriority === null) {
      setError("優先度の選択が無効です。");
      return;
    }
    setError("");
    try {
      await loadTasks(activeSearch, nextPriority, activeSort);
      setActivePriority(nextPriority);
    } catch (priorityError) {
      setError(messageFor(priorityError));
    }
  };

  const handleSortChange = async (value: string) => {
    if (value !== "asc" && value !== "desc") {
      setError("並び順の選択が無効です。");
      return;
    }
    setError("");
    try {
      await loadTasks(activeSearch, activePriority, value);
      setActiveSort(value);
    } catch (sortError) {
      setError(messageFor(sortError));
    }
  };

  const handleAttachment = async (taskId: string, file?: File) => {
    if (!file) return;
    setError("");
    if (file.size > maxAttachmentSize) {
      setError("添付ファイルは5 MiB以下にしてください。");
      return;
    }
    if (!allowedAttachmentContentTypes.has(file.type)) {
      setError("PNG、JPEG、PDF、テキストファイルのみ添付できます。");
      return;
    }
    const body = new FormData();
    body.append("file", file);
    try {
      await request(`/api/tasks/${taskId}/attachments`, { method: "POST", body });
      await loadTasks(activeSearch, activePriority, activeSort);
    } catch (attachmentError) {
      setError(messageFor(attachmentError));
    }
  };

  const handleDownload = async (taskId: string, attachmentId: string, fileName: string) => {
    setError("");
    try {
      const response = await fetch(
        `/api/tasks/${taskId}/attachments/${attachmentId}/content`,
        { credentials: "same-origin" },
      );
      if (!response.ok) {
        throw new Error(`添付ファイルの取得に失敗しました (${response.status})`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(messageFor(downloadError));
    }
  };

  const handleAttachmentDelete = async (taskId: string, attachmentId: string) => {
    setError("");
    try {
      await request<void>(
        `/api/tasks/${taskId}/attachments/${attachmentId}/content`,
        { method: "DELETE" },
      );
      await loadTasks(activeSearch, activePriority, activeSort);
    } catch (deleteError) {
      setError(messageFor(deleteError));
    }
  };

  if (checkingSession) {
    return <main className="page"><p role="status">確認中...</p></main>;
  }

  if (!user) {
    return (
      <main className="page auth-page">
        <section className="panel auth-panel">
          <h1>タスク管理</h1>
          <p>seed 済みアカウントでログインしてください。</p>
          {error && <p className="error" role="alert">{error}</p>}
          <form onSubmit={handleLogin}>
            <label>
              ユーザー名
              <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required />
            </label>
            <label>
              パスワード
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
            </label>
            <button disabled={loading} type="submit">ログイン</button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="topbar">
        <div>
          <h1>タスク管理</h1>
          <p>ログイン中: {user.username}</p>
        </div>
        <button className="secondary" onClick={handleLogout}>ログアウト</button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}

      <section className="panel">
        <h2>タスクを登録</h2>
        <form className="task-form" onSubmit={handleCreate}>
          <label>
            タイトル <span className="hint">(必須・120文字以内)</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} required />
          </label>
          <label>
            説明 <span className="hint">(任意・2,000文字以内)</span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
          </label>
          <label>
            優先度
            <select
              value={priority}
              onChange={(event) => {
                if (isTaskPriority(event.target.value)) setPriority(event.target.value);
              }}
            >
              <option value="high">高 (high)</option>
              <option value="medium">中 (medium)</option>
              <option value="low">低 (low)</option>
            </select>
          </label>
          <button disabled={loading} type="submit">登録</button>
        </form>
      </section>

      <section className="panel">
        <div className="list-heading">
          <h2>タスク一覧</h2>
          <form className="search-form" onSubmit={handleSearch}>
            <label className="visually-hidden" htmlFor="search">タイトル・説明で検索</label>
            <input id="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="タイトル・説明で検索" />
            <label className="visually-hidden" htmlFor="priority-filter">優先度で絞り込み</label>
            <select
              id="priority-filter"
              aria-label="優先度で絞り込み"
              value={activePriority}
              onChange={(event) => void handlePriorityChange(event.currentTarget.value)}
            >
              <option value="all">すべての優先度</option>
              <option value="high">高 (high)</option>
              <option value="medium">中 (medium)</option>
              <option value="low">低 (low)</option>
            </select>
            <label className="visually-hidden" htmlFor="sort-order">作成日時の並び順</label>
            <select
              id="sort-order"
              aria-label="作成日時の並び順"
              value={activeSort}
              onChange={(event) => void handleSortChange(event.currentTarget.value)}
            >
              <option value="desc">新しい順</option>
              <option value="asc">古い順</option>
            </select>
            <button type="submit">検索</button>
            <button
              className="secondary"
              type="button"
              onClick={() => {
                setSearch("");
                setActiveSearch("");
                void loadTasks("", activePriority, activeSort);
              }}
            >
              クリア
            </button>
          </form>
        </div>
        {tasks.length === 0 ? (
          <p className="empty">表示するタスクはありません。</p>
        ) : (
          <ul className="task-list">
            {tasks.map((task) => (
              <li className="task-card" key={task.taskId}>
                {editingId === task.taskId ? (
                  <form className="task-form" onSubmit={(event) => void handleEdit(event, task.taskId)}>
                    <label>
                      タイトル
                      <input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} required />
                    </label>
                    <label>
                      説明
                      <textarea value={editDescription} onChange={(event) => setEditDescription(event.target.value)} rows={3} />
                    </label>
                    <label>
                      優先度
                      <select
                        value={editPriority}
                        onChange={(event) => {
                          if (isTaskPriority(event.target.value)) {
                            setEditPriority(event.target.value);
                          }
                        }}
                      >
                        <option value="high">高 (high)</option>
                        <option value="medium">中 (medium)</option>
                        <option value="low">低 (low)</option>
                      </select>
                    </label>
                    <div className="actions">
                      <button disabled={loading} type="submit">保存</button>
                      <button className="secondary" type="button" onClick={() => setEditingId(null)}>キャンセル</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="task-title-row">
                      <h3>{task.title}</h3>
                      <span className={`priority priority-${task.priority}`}>
                        優先度: {task.priority}
                      </span>
                      <span className={`status status-${task.eventStatus}`}>
                        イベント: {task.eventStatus}
                      </span>
                    </div>
                    {task.description && <p className="description">{task.description}</p>}
                    <p className="timestamp">更新: {new Date(task.updatedAt).toLocaleString("ja-JP")}</p>
                    <div className="actions">
                      <button className="secondary" onClick={() => startEdit(task)}>編集</button>
                      <button className="danger" onClick={() => void handleDelete(task)}>削除</button>
                    </div>
                    <div className="attachments">
                      <h4>添付ファイル</h4>
                      {task.attachments.map((attachment) => (
                        <div className="attachment-row" key={attachment.attachmentId}>
                          <button
                            className="link-button"
                            onClick={() => void handleDownload(task.taskId, attachment.attachmentId, attachment.fileName)}
                          >
                            {attachment.fileName} ({attachment.size} bytes)
                          </button>
                          <button
                            className="text-danger"
                            onClick={() => void handleAttachmentDelete(task.taskId, attachment.attachmentId)}
                          >
                            削除
                          </button>
                        </div>
                      ))}
                      <label className="file-picker">
                        ファイルを追加 (5 MiB以下、PNG/JPEG/PDF/テキスト)
                        <input
                          type="file"
                          accept="image/png,image/jpeg,application/pdf,text/plain"
                          onChange={(event) => {
                            void handleAttachment(task.taskId, event.target.files?.[0]);
                            event.currentTarget.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default App;
