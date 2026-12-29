import "../styles/globals.css";

import Head from "next/head";

import Layout from "../components/Layout";
import { AuthProvider } from "../utils/auth";
import { ThemeProvider } from "../utils/theme";

export default function App({ Component, pageProps }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Head>
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        </Head>
        <Layout>
          <Component {...pageProps} />
        </Layout>
      </AuthProvider>
    </ThemeProvider>
  );
}
