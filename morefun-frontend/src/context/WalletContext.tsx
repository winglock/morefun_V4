import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface WalletContextType {
  account: string | null;
  balance: string;
  connectWallet: () => Promise<void>;
  isConnected: boolean;
}

const WalletContext = createContext<WalletContextType>({
  account: null,
  balance: '0',
  connectWallet: async () => {},
  isConnected: false,
});

// Insectarium Testnet 설정
const MEMECORE_CHAIN_ID_DECIMAL = 43522;
const MEMECORE_CHAIN_ID_HEX = '0xaa02';

const MEMECORE_NETWORK_PARAMS = {
  chainId: MEMECORE_CHAIN_ID_HEX,
  chainName: 'Insectarium Testnet',
  nativeCurrency: {
    name: 'Meme Token',
    symbol: 'M',
    decimals: 18,
  },
  rpcUrls: ['https://rpc.insectarium.memecore.net'],
  blockExplorerUrls: [], 
};

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<string | null>(null);
  const [balance, setBalance] = useState<string>('0');

  // 네트워크 전환/추가 함수
  const switchToMemeCore = async () => {
    const { ethereum } = window as any;
    if (!ethereum) return false;

    try {
      const currentChainId = await ethereum.request({ method: 'eth_chainId' });
      
      if (currentChainId.toLowerCase() === MEMECORE_CHAIN_ID_HEX.toLowerCase()) {
        return true;
      }

      await ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: MEMECORE_CHAIN_ID_HEX }],
      });
      return true;

    } catch (switchError: any) {
      if (switchError.code === 4902) {
        try {
          await ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [MEMECORE_NETWORK_PARAMS],
          });
          return true;
        } catch (addError) {
          console.error("Failed to add MemeCore network", addError);
          return false;
        }
      }
      console.error("Failed to switch network", switchError);
      return false;
    }
  };

  const fetchBalance = async (address: string) => {
    try {
      const { ethereum } = window as any;
      if (!ethereum) return;

      // 현재 네트워크 확인
      const currentChainId = await ethereum.request({ method: 'eth_chainId' });
      if (currentChainId.toLowerCase() !== MEMECORE_CHAIN_ID_HEX.toLowerCase()) {
        console.log("Wrong network, balance not fetched");
        setBalance("0.000");
        return;
      }

      const balanceHex = await ethereum.request({ 
        method: 'eth_getBalance', 
        params: [address, 'latest'] 
      });
      
      // BigInt로 안전하게 변환 (정밀도 손실 방지)
      const balanceWei = BigInt(balanceHex);
      // 소수점 처리: Wei를 Ether로 변환
      const balanceEther = Number(balanceWei) / 1e18;
      const balanceM = balanceEther.toFixed(4); // 소수점 4자리
      
      console.log("Balance fetched:", balanceM, "M");
      setBalance(balanceM);
    } catch (err) {
      console.error("Balance fetch failed", err);
      setBalance("0.000");
    }
  };

  const connectWallet = async () => {
    try {
      const { ethereum } = window as any;
      if (!ethereum) {
        alert("메타마스크를 설치해주세요!");
        return;
      }

      // 1. 지갑 연결
      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
      const userAccount = accounts[0];
      setAccount(userAccount);

      // 2. 네트워크 전환
      const isCorrectNetwork = await switchToMemeCore();
      
      if (isCorrectNetwork) {
        // 네트워크 전환 후 약간의 딜레이를 주고 잔액 조회
        setTimeout(() => fetchBalance(userAccount), 500);
      } else {
        alert("MemeCore 테스트넷으로 전환해야 게임을 이용할 수 있습니다.");
        setBalance("0.000");
      }

    } catch (err) {
      console.error("Wallet connection failed", err);
    }
  };

  const checkConnection = async () => {
    try {
      const { ethereum } = window as any;
      if (!ethereum) return;

      const accounts = await ethereum.request({ method: 'eth_accounts' });
      if (accounts.length > 0) {
        const userAccount = accounts[0];
        setAccount(userAccount);
        
        // 네트워크 확인
        const chainId = await ethereum.request({ method: 'eth_chainId' });
        
        if (chainId.toLowerCase() === MEMECORE_CHAIN_ID_HEX.toLowerCase()) {
          // 올바른 네트워크면 잔액 조회
          await fetchBalance(userAccount);
        } else {
          // 다른 네트워크면 전환 시도
          console.log("Wrong network detected, attempting to switch...");
          const switched = await switchToMemeCore();
          if (switched) {
            setTimeout(() => fetchBalance(userAccount), 500);
          }
        }
      }
    } catch (err) {
      console.error("Connection check failed", err);
    }
  };

  useEffect(() => {
    checkConnection();

    const { ethereum } = window as any;
    if (ethereum) {
      const handleAccountsChanged = (accounts: string[]) => {
        if (accounts.length > 0) {
          const newAccount = accounts[0];
          setAccount(newAccount);
          // 계정 변경 시 잔액 다시 조회
          setTimeout(() => fetchBalance(newAccount), 500);
        } else {
          setAccount(null);
          setBalance('0');
        }
      };

      const handleChainChanged = (chainId: string) => {
        console.log("Chain changed to:", chainId);
        // 네트워크 변경 시 현재 계정으로 잔액 갱신
        if (account) {
          if (chainId.toLowerCase() === MEMECORE_CHAIN_ID_HEX.toLowerCase()) {
            setTimeout(() => fetchBalance(account), 500);
          } else {
            setBalance("0.000");
          }
        }
      };

      ethereum.on('accountsChanged', handleAccountsChanged);
      ethereum.on('chainChanged', handleChainChanged);

      return () => {
        ethereum.removeListener('accountsChanged', handleAccountsChanged);
        ethereum.removeListener('chainChanged', handleChainChanged);
      };
    }
  }, [account]); // account를 의존성에 추가

  return (
    <WalletContext.Provider value={{ account, balance, connectWallet, isConnected: !!account }}>
      {children}
    </WalletContext.Provider>
  );
}

export const useWallet = () => useContext(WalletContext);