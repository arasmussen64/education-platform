// The modules vite.config.ts builds from ../content (its topicContent
// plugin): one topic's questions and exercises, and the list that says how
// to download each topic's. content.ts reads them.
declare module 'virtual:topic-loaders' {
  const loaders: Record<
    string,
    | (() => Promise<{
        default: import('./topicBundleTypes.ts').TopicBundle
      }>)
    | undefined
  >
  export default loaders
}
