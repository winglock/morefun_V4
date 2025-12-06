import '../styles/globals.css';
import type { AppProps } from 'next/app';
import Layout from '../components/layout/Layout';
// ★ 수정됨: Web3ModalProvider 대신 WalletProvider를 가져옵니다.
import { WalletProvider } from '../context/WalletContext'; 

export default function App({ Component, pageProps }: AppProps) {
  return (
    // ★ 수정됨: WalletProvider로 감싸줍니다.
    <WalletProvider>
      <Layout>
        <Component {...pageProps} />
      </Layout>
    </WalletProvider>
  );
}