import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html>
      <Head>
        <link 
          rel="stylesheet" 
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css" 
        />
        {/* TrustWallet провайдер */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.trustwallet = window.trustwallet || {};
              if (window.ethereum && window.ethereum.isTrustWallet) {
                window.trustwallet = window.ethereum;
              }
            `,
          }}
        />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}