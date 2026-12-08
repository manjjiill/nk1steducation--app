import React, { useMemo, useRef } from "react";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import type { PdfByteSource } from "@/lib/pdf/pdfSource";

import { buildStreamingViewerHtml } from "./streamingViewerHtml";

type Props = {
  source: PdfByteSource;
  initialPage: number;
  onLoaded?: (numberOfPages: number) => void;
  /** The first page is on screen: hide any loading cover. */
  onFirstPage?: () => void;
  /** `byReader`: the reader scrolled there, not the layout settling. */
  onPageChanged?: (page: number, byReader: boolean) => void;
  onError?: (message: string) => void;
};

/**
 * A PDF viewer that loads only what is being read. Used for notes on the
 * server (byte ranges) and saved notes (decrypted block by block).
 */
export default function StreamingPdfView({
  source,
  initialPage,
  onLoaded,
  onFirstPage,
  onPageChanged,
  onError,
}: Props) {
  const webViewRef = useRef<WebView>(null);

  // Built once per source; the start page is only read on first load.
  const initialPageRef = useRef(initialPage);
  const html = useMemo(() => {
    // Loaded on first use only: about 1.8 MB of PDF.js source.
    const { PDFJS_LIB, PDFJS_WORKER } =
      require("@/lib/pdf/pdfjsSource.generated") as {
        PDFJS_LIB: string;
        PDFJS_WORKER: string;
      };
    return buildStreamingViewerHtml(PDFJS_LIB, PDFJS_WORKER, {
      length: source.length,
      chunkSize: source.chunkSize,
      initialPage: initialPageRef.current,
    });
  }, [source]);

  const handleMessage = (event: WebViewMessageEvent) => {
    let message: {
      type: string;
      begin?: number;
      end?: number;
      numPages?: number;
      page?: number;
      byReader?: boolean;
      message?: string;
    };
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }

    switch (message.type) {
      case "range": {
        const begin = Number(message.begin);
        const end = Number(message.end);
        source
          .readRange(begin, end)
          .then((base64) => {
            webViewRef.current?.injectJavaScript(
              `window.__nkRange(${begin}, "${base64}"); true;`,
            );
          })
          .catch((error: unknown) => {
            onError?.(error instanceof Error ? error.message : String(error));
          });
        break;
      }
      case "loaded":
        onLoaded?.(Number(message.numPages));
        break;
      case "firstPage":
        onFirstPage?.();
        break;
      case "page":
        onPageChanged?.(Number(message.page), message.byReader === true);
        break;
      case "error":
        onError?.(message.message ?? "Could not open this PDF");
        break;
    }
  };

  return (
    <WebView
      ref={webViewRef}
      originWhitelist={["*"]}
      source={{ html, baseUrl: "https://pdf-viewer.nkeducation.local/" }}
      onMessage={handleMessage}
      javaScriptEnabled
      domStorageEnabled={false}
      allowFileAccess={false}
      allowsLinkPreview={false}
      setSupportMultipleWindows={false}
      // Links inside a PDF stay out of this view.
      onShouldStartLoadWithRequest={(request) =>
        request.url.startsWith("https://pdf-viewer.nkeducation.local") ||
        request.url.startsWith("blob:") ||
        request.url === "about:blank"
      }
      onContentProcessDidTerminate={() => webViewRef.current?.reload()}
      style={{ flex: 1, backgroundColor: "#f3f4f6" }}
    />
  );
}
