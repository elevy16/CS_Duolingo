/**
 * How the topics connect: buildsOn lists the prerequisite topics a topic
 * rests on, and leadsTo lists the topics it unlocks. The two sides are
 * reciprocal, so if A leads to B then B builds on A. Pseudocode and
 * logic-sets are true starting points with nothing before them, and
 * hci-graphics-ethics is the capstone that leads nowhere further.
 */
export interface TopicConnections {
  buildsOn: string[];
  leadsTo: string[];
}

export const topicConnections: Record<string, TopicConnections> = {
  "hash-map": { buildsOn: ["programming-fundamentals", "big-o", "probability-and-number-theory"], leadsTo: ["graphs", "dynamic-programming", "sql", "security-basics"] },
  "linked-list": { buildsOn: ["programming-fundamentals"], leadsTo: ["stacks-queues", "trees"] },
  "stacks-queues": { buildsOn: ["linked-list"], leadsTo: ["tree-traversals", "recursion", "memory", "concurrency-and-scheduling"] },
  "trees": { buildsOn: ["linked-list", "recursion"], leadsTo: ["tree-traversals", "graphs", "advanced-data-structures"] },
  "tree-traversals": { buildsOn: ["trees", "stacks-queues"], leadsTo: ["graph-algorithms"] },
  "graphs": { buildsOn: ["trees", "hash-map"], leadsTo: ["graph-algorithms"] },
  "advanced-data-structures": { buildsOn: ["trees", "binary-search"], leadsTo: ["graph-algorithms", "databases-deep"] },
  "big-o": { buildsOn: ["pseudocode", "discrete-math"], leadsTo: ["hash-map", "binary-search", "sorting", "complexity-classes"] },
  "recursion": { buildsOn: ["pseudocode", "stacks-queues"], leadsTo: ["trees", "sorting", "algorithm-strategies", "dynamic-programming"] },
  "binary-search": { buildsOn: ["big-o", "sorting"], leadsTo: ["advanced-data-structures"] },
  "two-pointers-sliding-window": { buildsOn: ["sorting"], leadsTo: ["algorithm-strategies", "strings"] },
  "sorting": { buildsOn: ["recursion", "big-o"], leadsTo: ["binary-search", "two-pointers-sliding-window"] },
  "algorithm-strategies": { buildsOn: ["recursion", "two-pointers-sliding-window"], leadsTo: ["dynamic-programming"] },
  "graph-algorithms": { buildsOn: ["graphs", "advanced-data-structures", "tree-traversals"], leadsTo: ["networking", "intelligent-systems"] },
  "dynamic-programming": { buildsOn: ["recursion", "algorithm-strategies", "hash-map"], leadsTo: ["intelligent-systems"] },
  "programming-fundamentals": { buildsOn: ["pseudocode"], leadsTo: ["hash-map", "linked-list", "strings", "oop-pillars"] },
  "strings": { buildsOn: ["programming-fundamentals", "data-representation", "two-pointers-sliding-window"], leadsTo: ["web-apis", "automata"] },
  "pseudocode": { buildsOn: [], leadsTo: ["big-o", "recursion", "programming-fundamentals"] },
  "oop-pillars": { buildsOn: ["programming-fundamentals"], leadsTo: ["polymorphism", "programming-languages"] },
  "polymorphism": { buildsOn: ["oop-pillars"], leadsTo: ["software-engineering", "programming-languages"] },
  "memory": { buildsOn: ["data-representation", "stacks-queues", "programming-languages"], leadsTo: ["processes-threads", "architecture", "operating-systems"] },
  "sql": { buildsOn: ["relations-and-proofs", "hash-map"], leadsTo: ["web-apis", "databases-deep"] },
  "web-apis": { buildsOn: ["networking", "sql", "strings"], leadsTo: ["software-engineering", "security-basics"] },
  "processes-threads": { buildsOn: ["memory", "architecture"], leadsTo: ["operating-systems", "concurrency-and-scheduling"] },
  "digital-logic": { buildsOn: ["logic-sets", "data-representation"], leadsTo: ["architecture", "automata"] },
  "architecture": { buildsOn: ["digital-logic", "data-representation", "memory"], leadsTo: ["processes-threads", "operating-systems"] },
  "logic-sets": { buildsOn: [], leadsTo: ["digital-logic", "discrete-math", "relations-and-proofs", "data-representation"] },
  "discrete-math": { buildsOn: ["logic-sets"], leadsTo: ["big-o", "complexity-classes", "automata", "probability-and-number-theory"] },
  "complexity-classes": { buildsOn: ["big-o", "discrete-math", "automata"], leadsTo: ["intelligent-systems"] },
  "automata": { buildsOn: ["discrete-math", "strings", "digital-logic"], leadsTo: ["complexity-classes", "programming-languages"] },
  "operating-systems": { buildsOn: ["processes-threads", "architecture", "memory"], leadsTo: ["networking", "concurrency-and-scheduling"] },
  "networking": { buildsOn: ["operating-systems", "graph-algorithms"], leadsTo: ["web-apis", "distributed-systems"] },
  "databases-deep": { buildsOn: ["sql", "advanced-data-structures", "relations-and-proofs"], leadsTo: ["software-engineering", "distributed-systems"] },
  "software-engineering": { buildsOn: ["polymorphism", "web-apis", "databases-deep", "programming-languages"], leadsTo: ["distributed-systems", "hci-graphics-ethics"] },
  "programming-languages": { buildsOn: ["automata", "oop-pillars", "polymorphism"], leadsTo: ["memory", "software-engineering"] },
  "relations-and-proofs": { buildsOn: ["logic-sets"], leadsTo: ["sql", "databases-deep"] },
  "probability-and-number-theory": { buildsOn: ["discrete-math"], leadsTo: ["hash-map", "security-basics", "intelligent-systems"] },
  "data-representation": { buildsOn: ["logic-sets"], leadsTo: ["strings", "memory", "digital-logic", "architecture"] },
  "concurrency-and-scheduling": { buildsOn: ["processes-threads", "operating-systems", "stacks-queues"], leadsTo: ["distributed-systems"] },
  "distributed-systems": { buildsOn: ["networking", "concurrency-and-scheduling", "databases-deep", "software-engineering"], leadsTo: ["security-basics"] },
  "security-basics": { buildsOn: ["probability-and-number-theory", "hash-map", "distributed-systems", "web-apis"], leadsTo: ["hci-graphics-ethics"] },
  "intelligent-systems": { buildsOn: ["graph-algorithms", "probability-and-number-theory", "dynamic-programming", "complexity-classes"], leadsTo: ["hci-graphics-ethics"] },
  "hci-graphics-ethics": { buildsOn: ["software-engineering", "security-basics", "intelligent-systems"], leadsTo: [] },
};
