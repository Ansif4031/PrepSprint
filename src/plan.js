export const areas = [
  "DSA",
  "AI Coding",
  "AI Project",
  "System Design",
  "Open Source",
  "Jobs",
  "Behavioral",
  "Communication",
  "Cloud",
  "ML/AI",
];
export const routine = [
  "Solve DSA problems",
  "System design / AI project",
  "Send job applications",
  "Open source / AI coding",
  "Speaking practice",
];
export const targets = [10, 12, 13, 15, 15, 15, 15, 15, 12, 12, 10, 6];
const curriculum = [
  "Arrays and hashing|Build a Node.js model client|Scope the RAG chatbot|HTTP and load balancing|Shortlist three Node.js repositories|Benchmark backend and AI salaries|Draft a project ownership story|Record a self-introduction|Dockerize a Node.js API|Study tokenization",
  "Two pointers and strings|Stream model responses|Ingest and chunk documents|Design a URL shortener|Run repository tests locally|Rewrite résumé with impact metrics|Write a conflict story|Explain a production incident|Create a Docker Compose stack|Compare embedding models",
  "Linked lists and stacks|Validate structured outputs|Index embeddings in pgvector|Design a rate limiter|Claim a good first issue|Request targeted referrals|Document a failure and lessons|Rehearse a project walkthrough|Configure Kubernetes locally|Measure retrieval accuracy",
  "Trees and binary search|Implement tool calling in Node.js|Build the RAG retrieval pipeline|Design a notification system|Submit a first pull request|Apply to backend and AI roles|Prepare two STAR stories|Practice explaining trade-offs|Deploy an API to Kubernetes|Compare vector search metrics",
  "Heaps and intervals|Handle model retries and timeouts|Add citations and an Angular UI|Design a claims pipeline|Respond to code review|Follow up with recruiters|Prepare a mentoring story|Practice concise answers|Configure ingress and TLS|Evaluate hallucinations",
  "Graphs and BFS|Write prompt regression tests|Publish the chatbot demo|Design a chat app|Add integration tests upstream|Review application conversion|Rehearse leadership examples|Record a mock interview|Set container resource limits|Explore reranking",
  "DFS and backtracking|Implement an agent loop|Define agent tools and permissions|Design a job queue|Pick a second contribution|Target AI infrastructure teams|Prepare an ambiguity story|Explain agent architecture|Create Kubernetes manifests|Compare inference costs",
  "Dynamic programming|Add tool execution limits|Persist agent runs in PostgreSQL|Design a news feed|Submit a second PR|Reconnect with past colleagues|Describe a difficult decision|Run a design mock|Configure autoscaling|Test prompt injection defenses",
  "Advanced graphs|Trace model and tool calls|Deploy the agent to Kubernetes|Design distributed caching|Resolve review comments|Prepare company briefs|Practice salary discussions|Present both demos|Set up logs and metrics|Measure end-to-end latency",
  "Greedy algorithms|Optimize request batching|Load test the agent|Design a payment service|Improve contributor docs|Prioritize active interviews|Polish STAR results|Run a behavioral mock|Test rolling updates|Evaluate agent success rates",
  "Mixed timed problems|Review AI coding exercises|Publish architecture diagrams|Practice a design mock|Follow up on open PRs|Compare compensation packages|Prepare interviewer questions|Practice a live coding narration|Review cloud costs|Review transformer basics",
  "Weak topics|Rebuild a tool from memory|Verify demos and README links|Review scaling trade-offs|Summarize merged contributions|Plan offer negotiations|Review the story bank|Complete a final mock|Rehearse deployment recovery|Explain RAG evaluation",
];
export const plan = () =>
  curriculum.flatMap((row, i) =>
    row
      .split("|")
      .map((title, j) => ({
        id: i * 10 + j,
        week: i + 1,
        area: areas[j],
        title: j
          ? title
          : "Solve " + targets[i] + " problems on " + title.toLowerCase(),
        done: false,
      })),
  );
