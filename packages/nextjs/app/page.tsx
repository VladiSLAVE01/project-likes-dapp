"use client";

import { useEffect, useState } from "react";
import { BrowserProvider, Contract, ethers } from "ethers";

const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const HARDHAT_CHAIN_ID = "0x7a69"; // 31337

const CONTRACT_ABI = [
  "function createProject(string memory _name, string memory _description) external",
  "function likeProject(uint256 _projectId) external",
  "function getAllProjects() external view returns (tuple(uint256 id, string name, string description, address author, uint256 likesCount)[])",
  "event ProjectCreated(uint256 indexed id, string name, address indexed author)",
  "event ProjectLiked(uint256 indexed id, address indexed liker, uint256 newLikesCount)",
];

interface ProjectItem {
  id: bigint;
  name: string;
  description: string;
  author: string;
  likesCount: bigint;
}

declare global {
  interface Window {
    ethereum?: ethers.Eip1193Provider;
  }
}

export default function HomePage() {
  const [account, setAccount] = useState<string>("");
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  async function ensureHardhatNetwork() {
    if (!window.ethereum) {
      throw new Error("MetaMask не установлен в браузере");
    }
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: HARDHAT_CHAIN_ID }],
      });
    } catch (switchError: unknown) {
      const code = (switchError as { code?: number })?.code;
      if (code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: HARDHAT_CHAIN_ID,
              chainName: "Hardhat Local",
              rpcUrls: ["http://127.0.0.1:8545"],
              nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
            },
          ],
        });
      } else {
        throw switchError;
      }
    }
  }

  async function connectWallet() {
    try {
      setLoading(true);
      setStatus("");
      await ensureHardhatNetwork();
      const provider = new BrowserProvider(window.ethereum!);
      const accounts = (await provider.send("eth_requestAccounts", [])) as string[];
      if (accounts[0]) {
        setAccount(accounts[0]);
        await loadProjects(provider);
      }
    } catch (err: unknown) {
      setStatus(`Ошибка подключения: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }

  async function loadProjects(customProvider?: BrowserProvider) {
    try {
      const provider =
        customProvider ??
        (window.ethereum ? new BrowserProvider(window.ethereum) : new ethers.JsonRpcProvider("http://127.0.0.1:8545"));
      const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
      const list = (await contract.getAllProjects()) as ProjectItem[];
      setProjects(list);
    } catch (err: unknown) {
      setStatus(`Не удалось загрузить проекты: ${(err as Error).message}`);
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      setStatus("Заполни название и описание проекта");
      return;
    }
    try {
      setLoading(true);
      setStatus("Отправка транзакции создания проекта...");
      await ensureHardhatNetwork();
      const provider = new BrowserProvider(window.ethereum!);
      const signer = await provider.getSigner();
      const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const tx = await contract.createProject(name.trim(), description.trim());
      await tx.wait();

      setName("");
      setDescription("");
      setStatus("Проект успешно создан в блокчейне!");
      await loadProjects(provider);
    } catch (err: unknown) {
      const reason =
        (err as { shortMessage?: string; reason?: string; message?: string }).shortMessage ||
        (err as { reason?: string }).reason ||
        (err as Error).message;
      setStatus(`Ошибка: ${reason}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleLike(projectId: bigint) {
    try {
      setLoading(true);
      setStatus(`Отправка лайка проекту #${projectId.toString()}...`);
      await ensureHardhatNetwork();
      const provider = new BrowserProvider(window.ethereum!);
      const signer = await provider.getSigner();
      const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const tx = await contract.likeProject(projectId);
      await tx.wait();

      setStatus(`Лайк засчитан для проекта #${projectId.toString()}!`);
      await loadProjects(provider);
    } catch (err: unknown) {
      const reason =
        (err as { shortMessage?: string; reason?: string; message?: string }).shortMessage ||
        (err as { reason?: string }).reason ||
        (err as Error).message;
      setStatus(`Транзакция отклонена: ${reason}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
    if (window.ethereum && "on" in window.ethereum) {
      const eth = window.ethereum as ethers.Eip1193Provider & {
        on: (event: string, cb: (accs: string[]) => void) => void;
      };
      eth.on("accountsChanged", (accs: string[]) => {
        setAccount(accs[0] ?? "");
      });
    }
  }, []);

  return (
    <main style={{ maxWidth: 760, margin: "40px auto", padding: "0 16px", fontFamily: "sans-serif" }}>
      <h1>ProjectLikes DApp</h1>
      <p style={{ color: "#555" }}>
        Контракт: <code>{CONTRACT_ADDRESS}</code> | Сеть: Hardhat Local (31337)
      </p>

      <div style={{ marginBottom: 24 }}>
        {account ? (
          <div>
            Подключён кошелёк: <strong>{account}</strong>
          </div>
        ) : (
          <button onClick={connectWallet} disabled={loading} style={{ padding: "10px 18px", cursor: "pointer" }}>
            Подключить MetaMask
          </button>
        )}
      </div>

      {status && (
        <div
          style={{
            padding: 12,
            marginBottom: 20,
            background: "#f3f4f6",
            borderLeft: "4px solid #2563eb",
            wordBreak: "break-word",
          }}
        >
          {status}
        </div>
      )}

      <form onSubmit={handleCreateProject} style={{ display: "grid", gap: 10, marginBottom: 32 }}>
        <h2>Создать проект</h2>
        <input
          type="text"
          placeholder="Название проекта"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: 8 }}
        />
        <textarea
          placeholder="Краткое описание"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          style={{ padding: 8 }}
        />
        <button type="submit" disabled={loading} style={{ padding: "10px 16px", cursor: "pointer", width: "fit-content" }}>
          Создать проект
        </button>
      </form>

      <h2>Список проектов ({projects.length})</h2>
      {projects.length === 0 ? (
        <p>Проектов пока нет — создай первый через форму выше.</p>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {projects.map((p) => (
            <div
              key={p.id.toString()}
              style={{ border: "1px solid #d1d5db", borderRadius: 8, padding: 14 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>
                  #{p.id.toString()} — {p.name}
                </strong>
                <button
                  onClick={() => handleLike(p.id)}
                  disabled={loading}
                  style={{ padding: "6px 14px", cursor: "pointer" }}
                >
                  Лайк ({p.likesCount.toString()})
                </button>
              </div>
              <p style={{ margin: "8px 0" }}>{p.description}</p>
              <small style={{ color: "#6b7280" }}>Автор: {p.author}</small>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
