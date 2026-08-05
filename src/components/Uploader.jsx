import React from "react";
import { FileUploaderRegular } from "@uploadcare/react-uploader";
import "@uploadcare/react-uploader/core.css";

/**
 * Uploader Component
 * Implements Uploadcare's modern File Uploader with grid view and purple theme.
 *
 * @param {Object} props
 * @param {Function} props.onUploadComplete - Callback when upload is finished
 * @param {string} [props.ctxName] - Optional context name for the uploader
 */
export default function Uploader({ onUploadComplete, ctxName }) {
  return (
    <FileUploaderRegular
      pubkey="be5cad4829639acfc54b"
      classNameUploader="uc-light uc-purple"
      sourceList="local, camera, gdrive, facebook"
      userAgentIntegration="llm-react"
      filesViewMode="grid"
      ctxName={ctxName}
      onModalClose={() => {
        // Optional: handle modal close if needed
      }}
      onDoneClick={(event) => {
        if (onUploadComplete && event.allEntries) {
          const successFiles = event.allEntries
            .filter(f => f.status === 'success' && f.fileInfo)
            .map(f => f.fileInfo);
          onUploadComplete(successFiles);
        }
      }}
    />
  );
}
