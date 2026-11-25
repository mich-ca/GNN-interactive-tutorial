
/* =========================================================
   GRAPHLAB
   Interactive demonstrations:
   1. BFS and DFS traversal
   2. Message passing and node updates
   3. Multi-layer receptive fields
   4. GCN, GraphSAGE, and GAT comparison
   ========================================================= */

   const SVG_NS = "http://www.w3.org/2000/svg";

   /* ---------------------------------------------------------
      SHARED GRAPH DATA AND SVG HELPERS
      --------------------------------------------------------- */
   
   const traversalGraph = {
     nodes: ["A", "B", "C", "D", "E", "F", "G"],
     positions: {
       A: [260, 45],
       B: [125, 125],
       C: [395, 125],
       D: [65, 245],
       E: [195, 245],
       F: [395, 245],
       G: [260, 300]
     },
     edges: [
       ["A", "B"],
       ["A", "C"],
       ["B", "D"],
       ["B", "E"],
       ["C", "F"],
       ["E", "F"],
       ["D", "G"],
       ["F", "G"]
     ]
   };
   
   const messageGraph = traversalGraph;
   
   const initialFeatures = {
     A: [0.8, 0.2],
     B: [0.6, 0.9],
     C: [0.4, 0.7],
     D: [0.3, 0.5],
     E: [0.9, 0.4],
     F: [0.2, 0.8],
     G: [0.5, 0.6]
   };
   
   function adjacencyList(graph) {
     const result = {};
   
     graph.nodes.forEach(node => {
       result[node] = [];
     });
   
     graph.edges.forEach(([a, b]) => {
       result[a].push(b);
       result[b].push(a);
     });
   
     return result;
   }
   
   function createSvgElement(tag, attributes = {}) {
     const element = document.createElementNS(SVG_NS, tag);
   
     Object.entries(attributes).forEach(([key, value]) => {
       element.setAttribute(key, value);
     });
   
     return element;
   }
   
   function renderGraph(svg, graph, nodeStates = {}, edgeStates = {}) {
     if (!svg) return;
   
     svg.innerHTML = "";
   
     const edgeLayer = createSvgElement("g", { class: "edge-layer" });
     const nodeLayer = createSvgElement("g", { class: "node-layer" });
   
     graph.edges.forEach(([a, b]) => {
       const [x1, y1] = graph.positions[a];
       const [x2, y2] = graph.positions[b];
   
       const edge = createSvgElement("line", {
         x1,
         y1,
         x2,
         y2,
         class: `graph-edge ${edgeStates[`${a}-${b}`] || edgeStates[`${b}-${a}`] || ""}`,
         "data-edge": `${a}-${b}`
       });
   
       edgeLayer.appendChild(edge);
     });
   
     graph.nodes.forEach(node => {
       const [x, y] = graph.positions[node];
       const stateClasses = nodeStates[node] || [];
   
       const circle = createSvgElement("circle", {
         cx: x,
         cy: y,
         r: 23,
         class: `graph-node ${stateClasses.join(" ")}`,
         "data-node": node
       });
   
       const label = createSvgElement("text", {
         x,
         y: y + 1,
         class: "graph-label"
       });
   
       label.textContent = node;
   
       nodeLayer.appendChild(circle);
       nodeLayer.appendChild(label);
     });
   
     svg.appendChild(edgeLayer);
     svg.appendChild(nodeLayer);
   }
   
   function addNodeState(states, node, state) {
     if (!states[node]) states[node] = [];
     if (!states[node].includes(state)) states[node].push(state);
   }
   
   function formatVector(vector) {
     return `[${vector.map(value => Number(value).toFixed(2)).join(", ")}]`;
   }
   
   function roundVector(vector) {
     return vector.map(value => Math.round(value * 100) / 100);
   }
   
   /* ---------------------------------------------------------
      01. BFS / DFS TRAVERSAL
      --------------------------------------------------------- */
   
   const traversalSvg = document.getElementById("traversal-graph");
   const traversalMode = document.getElementById("traversal-mode");
   const traversalStepButton = document.getElementById("traversal-step");
   const traversalResetButton = document.getElementById("traversal-reset");
   
   const traversalAdjacency = adjacencyList(traversalGraph);
   
   let traversalState = {};
   
   function resetTraversal() {
     traversalState = {
       mode: traversalMode.value,
       frontier: ["A"],
       visited: [],
       current: null,
       steps: 0,
       finished: false,
       traversedEdges: []
     };
   
     renderTraversal();
   }
   
   function getTraversalNodeStates() {
     const states = {};
   
     traversalState.visited.forEach(node => {
       addNodeState(states, node, "is-visited");
     });
   
     traversalState.frontier.forEach(node => {
       if (!traversalState.visited.includes(node)) {
         addNodeState(states, node, "is-frontier");
       }
     });
   
     if (traversalState.current) {
       addNodeState(states, traversalState.current, "is-processing");
     }
   
     return states;
   }
   
   function getTraversalEdgeStates() {
     const states = {};
   
     traversalState.traversedEdges.forEach(edge => {
       states[edge] = "is-traversed";
     });
   
     return states;
   }
   
   function renderTraversal() {
     if (!traversalSvg) return;
   
     renderGraph(
       traversalSvg,
       traversalGraph,
       getTraversalNodeStates(),
       getTraversalEdgeStates()
     );
   
     const mode = traversalState.mode;
     const queueMode = mode === "bfs";
   
     document.getElementById("frontier-label").textContent =
       queueMode ? "QUEUE · FRONT TO BACK" : "STACK · TOP AT LEFT";
   
     document.getElementById("traversal-count").textContent =
       traversalState.steps;
   
     document.getElementById("visited-count").textContent =
       `${traversalState.visited.length} / ${traversalGraph.nodes.length}`;
   
     const frontierElement = document.getElementById("frontier");
     const visitElement = document.getElementById("visit-order");
   
     frontierElement.innerHTML = "";
   
     if (traversalState.frontier.length === 0) {
       frontierElement.innerHTML = '<span class="muted">Empty</span>';
     } else {
       const displayFrontier = queueMode
         ? traversalState.frontier
         : [...traversalState.frontier].reverse();
   
       displayFrontier.forEach((node, index) => {
         const token = document.createElement("span");
         token.className = "token";
   
         if (!queueMode && index === 0) {
           token.classList.add("current");
         }
   
         token.textContent = node;
         frontierElement.appendChild(token);
       });
     }
   
     visitElement.innerHTML = "";
   
     if (traversalState.visited.length === 0) {
       visitElement.innerHTML = '<span class="muted">—</span>';
     } else {
       traversalState.visited.forEach(node => {
         const token = document.createElement("span");
         token.className = "token visited";
         token.textContent = node;
         visitElement.appendChild(token);
       });
     }
   
     const status = document.getElementById("traversal-status");
     const description = document.getElementById("traversal-description");
   
     if (traversalState.finished) {
       status.textContent = "Traversal complete";
       description.textContent =
         `All reachable nodes were visited using ${queueMode ? "BFS" : "DFS"}.`;
     } else if (traversalState.current) {
       status.textContent = `Currently visiting ${traversalState.current}`;
       description.textContent = queueMode
         ? "BFS visits the current node, then adds its unvisited neighbors to the back of the queue."
         : "DFS visits the current node, then explores an unvisited neighbor as deeply as possible.";
     } else {
       status.textContent = "Ready to begin";
       description.textContent =
         "Start at node A. The algorithm will determine the order in which the other nodes are explored.";
     }
   
     traversalStepButton.disabled = traversalState.finished;
     traversalStepButton.textContent = traversalState.finished
       ? "Complete"
       : "Next step";
   }
   
   function stepTraversal() {
     if (traversalState.finished) return;
   
     const isBfs = traversalState.mode === "bfs";
   
     const current = isBfs
       ? traversalState.frontier.shift()
       : traversalState.frontier.pop();
   
     if (!current) {
       traversalState.finished = true;
       renderTraversal();
       return;
     }
   
     traversalState.current = current;
     traversalState.steps += 1;
   
     if (!traversalState.visited.includes(current)) {
       traversalState.visited.push(current);
     }
   
     const neighbors = traversalAdjacency[current];
   
     // Reverse the DFS neighbor order so the visual traversal follows
     // the same left-to-right order as BFS when using the stack.
     const orderedNeighbors = isBfs
       ? neighbors
       : [...neighbors].reverse();
   
     orderedNeighbors.forEach(neighbor => {
       const alreadyVisited = traversalState.visited.includes(neighbor);
       const alreadyQueued = traversalState.frontier.includes(neighbor);
   
       if (!alreadyVisited && !alreadyQueued) {
         traversalState.frontier.push(neighbor);
         traversalState.traversedEdges.push(`${current}-${neighbor}`);
       }
     });
   
     // Retain the active node as the current node for this rendered step.
     // On the next step, it remains green as a visited node.
     if (traversalState.frontier.length === 0) {
       traversalState.finished = true;
     }
   
     renderTraversal();
   }
   
   traversalStepButton?.addEventListener("click", stepTraversal);
   traversalResetButton?.addEventListener("click", resetTraversal);
   
   traversalMode?.addEventListener("change", resetTraversal);
   
   resetTraversal();
   
   /* ---------------------------------------------------------
      02. MESSAGE PASSING
      --------------------------------------------------------- */
   
   const messageSvg = document.getElementById("message-graph");
   const messageStepButton = document.getElementById("message-step");
   const messageResetButton = document.getElementById("message-reset");
   const messageTargetSelect = document.getElementById("message-target");
   
   const messageAdjacency = adjacencyList(messageGraph);
   
   let messageState = {};
   
   function resetMessagePassing() {
     messageState = {
       target: messageTargetSelect?.value || "B",
       stage: 0,
       features: structuredClone(initialFeatures),
       messages: {},
       aggregate: null,
       updated: null,
       completed: false
     };
   
     renderMessagePassing();
   }
   
   function getTargetNeighbors() {
     return messageAdjacency[messageState.target] || [];
   }
   
   function calculateMessages() {
     const neighbors = getTargetNeighbors();
   
     const messages = {};
   
     neighbors.forEach(neighbor => {
       messages[neighbor] = [...messageState.features[neighbor]];
     });
   
     return messages;
   }
   
   function calculateMean(messages) {
     const vectors = Object.values(messages);
   
     if (vectors.length === 0) return [0, 0];
   
     const total = [0, 0];
   
     vectors.forEach(vector => {
       total[0] += vector[0];
       total[1] += vector[1];
     });
   
     return roundVector([
       total[0] / vectors.length,
       total[1] / vectors.length
     ]);
   }
   
   function calculateUpdatedRepresentation() {
     const own = messageState.features[messageState.target];
     const aggregate = messageState.aggregate;
   
     // Simplified update:
     // new representation = mean of the node's own vector
     // and the aggregated neighbor vector.
     return roundVector([
       (own[0] + aggregate[0]) / 2,
       (own[1] + aggregate[1]) / 2
     ]);
   }
   
   function renderMessageGraph() {
     const states = {};
     const edgeStates = {};
     const target = messageState.target;
     const neighbors = getTargetNeighbors();
   
     // The target remains outlined in violet across all stages.
     addNodeState(states, target, "is-selected");
   
     if (messageState.stage === 1) {
       neighbors.forEach(neighbor => {
         addNodeState(states, neighbor, "is-sending");
         addNodeState(states, target, "is-receiving");
         edgeStates[`${neighbor}-${target}`] = "is-message";
       });
     }
   
     if (messageState.stage === 2) {
       addNodeState(states, target, "is-processing");
     }
   
     if (messageState.stage === 3) {
       addNodeState(states, target, "is-updated");
     }
   
     renderGraph(messageSvg, messageGraph, states, edgeStates);
   }
   
   function renderFeatureValues() {
     const container = document.getElementById("feature-values");
     if (!container) return;
   
     container.innerHTML = "";
   
     messageGraph.nodes.forEach(node => {
       const row = document.createElement("div");
       row.className = "feature-row";
   
       const name = document.createElement("span");
       name.textContent = node === messageState.target
         ? `${node} · target`
         : `Node ${node}`;
   
       const value = document.createElement("code");
       value.textContent = formatVector(messageState.features[node]);
   
       row.append(name, value);
       container.appendChild(row);
     });
   }
   
   function renderMessageDetails() {
     const details = document.getElementById("message-details");
     if (!details) return;
   
     const target = messageState.target;
     const neighbors = getTargetNeighbors();
   
     if (messageState.stage === 0) {
       details.textContent =
         `Target node ${target} is connected to ${neighbors.join(", ")}. ` +
         "Generate messages from these neighbors to begin.";
       return;
     }
   
     if (messageState.stage === 1) {
       details.innerHTML = "";
   
       neighbors.forEach(neighbor => {
         const line = document.createElement("div");
         line.className = "trace-line";
         line.innerHTML =
           `<strong>${neighbor} → ${target}</strong>: ` +
           `${formatVector(messageState.messages[neighbor])}`;
         details.appendChild(line);
       });
   
       return;
     }
   
     if (messageState.stage === 2) {
       details.innerHTML =
         `<div class="trace-line"><strong>Incoming messages:</strong> ` +
         `${neighbors.map(n => n).join(", ")}</div>` +
         `<div class="trace-line"><strong>Aggregation:</strong> Mean</div>` +
         `<div class="trace-line"><strong>Aggregate vector:</strong> ` +
         `${formatVector(messageState.aggregate)}</div>`;
       return;
     }
   
     details.innerHTML =
       `<div class="trace-line"><strong>Previous representation:</strong> ` +
       `${formatVector(initialFeatures[target])}</div>` +
       `<div class="trace-line"><strong>Aggregate:</strong> ` +
       `${formatVector(messageState.aggregate)}</div>` +
       `<div class="trace-line"><strong>Updated representation:</strong> ` +
       `${formatVector(messageState.updated)}</div>`;
   }
   
   function renderMessagePassing() {
     if (!messageSvg) return;
   
     renderMessageGraph();
     renderFeatureValues();
     renderMessageDetails();
   
     const phaseNumber = document.getElementById("phase-number");
     const phaseTitle = document.getElementById("phase-title");
     const phaseDescription = document.getElementById("phase-description");
     const progress = document.getElementById("phase-progress-fill");
   
     const stageInfo = [
       {
         title: "Ready to begin",
         description: `Node ${messageState.target} will collect messages from its immediate neighbors.`,
         progress: "0%"
       },
       {
         title: "1. Message generation",
         description: `The neighbors of ${messageState.target} send their current feature vectors to the target. Blue highlights identify the nodes and edges participating in message exchange.`,
         progress: "33%"
       },
       {
         title: "2. Aggregation",
         description: `The incoming messages are combined using element-wise mean aggregation. The target node is highlighted in amber because its information is being processed.`,
         progress: "66%"
       },
       {
         title: "3. Node update",
         description: `The target combines its previous representation with the aggregated message. Its new representation is highlighted in green.`,
         progress: "100%"
       }
     ];
   
     const info = stageInfo[messageState.stage];
   
     phaseNumber.textContent = `STEP ${messageState.stage} / 3`;
     phaseTitle.textContent = info.title;
     phaseDescription.textContent = info.description;
     progress.style.width = info.progress;
   
     messageStepButton.disabled = messageState.stage === 3;
     messageStepButton.textContent = messageState.stage === 3
       ? "Layer complete"
       : "Next step";
   }
   
   function stepMessagePassing() {
     if (messageState.stage === 0) {
       messageState.messages = calculateMessages();
       messageState.stage = 1;
       renderMessagePassing();
       return;
     }
   
     if (messageState.stage === 1) {
       messageState.aggregate = calculateMean(messageState.messages);
       messageState.stage = 2;
       renderMessagePassing();
       return;
     }
   
     if (messageState.stage === 2) {
       messageState.updated = calculateUpdatedRepresentation();
   
       // Commit the updated vector for the selected node.
       messageState.features[messageState.target] = [
         ...messageState.updated
       ];
   
       messageState.stage = 3;
       renderMessagePassing();
     }
   }
   
   messageStepButton?.addEventListener("click", stepMessagePassing);
   messageResetButton?.addEventListener("click", resetMessagePassing);
   
   messageTargetSelect?.addEventListener("change", resetMessagePassing);
   
   resetMessagePassing();
   
   /* ---------------------------------------------------------
      03. RECEPTIVE FIELD / MULTIPLE LAYERS
      --------------------------------------------------------- */
   
   const layerSvg = document.getElementById("layer-graph");
   const centerNodeSelect = document.getElementById("center-node");
   const layerSlider = document.getElementById("layer-slider");
   
   const layerAdjacency = adjacencyList(traversalGraph);
   
   function calculateDistances(startNode) {
     const distances = {};
     const queue = [startNode];
   
     distances[startNode] = 0;
   
     while (queue.length > 0) {
       const current = queue.shift();
   
       layerAdjacency[current].forEach(neighbor => {
         if (distances[neighbor] === undefined) {
           distances[neighbor] = distances[current] + 1;
           queue.push(neighbor);
         }
       });
     }
   
     return distances;
   }
   
   function renderReceptiveField() {
     if (!layerSvg || !layerSlider || !centerNodeSelect) return;
   
     const center = centerNodeSelect.value;
     const layers = Number(layerSlider.value);
     const distances = calculateDistances(center);
     const states = {};
   
     Object.entries(distances).forEach(([node, distance]) => {
       if (distance === 0) {
         addNodeState(states, node, "is-selected");
       } else if (distance <= layers) {
         if (distance === 1) {
           addNodeState(states, node, "is-hop-one");
         } else if (distance === 2) {
           addNodeState(states, node, "is-hop-two");
         } else {
           addNodeState(states, node, "is-hop-three");
         }
       }
     });
   
     renderGraph(layerSvg, traversalGraph, states);
   
     document.getElementById("layer-count").textContent = layers;
   
     const title = document.getElementById("layer-explanation");
     const description = document.getElementById("layer-description");
     const details = document.getElementById("layer-details");
   
     if (layers === 0) {
       title.textContent = "Center node only";
       description.textContent =
         "With zero message-passing layers, the node has not yet incorporated information from its neighbors.";
     } else {
       title.textContent = `${layers}-hop receptive field`;
       description.textContent =
         `After ${layers} message-passing layer(s), node ${center} can incorporate information from nodes up to ${layers} edges away.`;
     }
   
     details.innerHTML = "";
   
     const orderedNodes = traversalGraph.nodes
       .filter(node => distances[node] !== undefined)
       .sort((a, b) => distances[a] - distances[b] || a.localeCompare(b));
   
     orderedNodes.forEach(node => {
       const distance = distances[node];
   
       const row = document.createElement("div");
       row.className = "reach-item";
   
       const left = document.createElement("span");
       left.className = "hop-chip";
   
       const dot = document.createElement("i");
       dot.className = "hop-dot " +
         (distance === 0 ? "center" :
           distance === 1 ? "one" :
             distance === 2 ? "two" : "three");
   
       const label = document.createElement("span");
       label.textContent = node === center
         ? `${node} · center`
         : `Node ${node}`;
   
       left.append(dot, label);
   
       const right = document.createElement("span");
       right.textContent = distance === 0
         ? "0 hops"
         : `${distance} ${distance === 1 ? "hop" : "hops"}`;
   
       row.append(left, right);
       details.appendChild(row);
     });
   
     const outside = traversalGraph.nodes.filter(node =>
       distances[node] === undefined || distances[node] > layers
     );
   
     if (outside.length > 0) {
       const note = document.createElement("p");
       note.className = "small-copy";
       note.style.marginTop = "0.5rem";
       note.textContent = `Outside the current receptive field: ${outside.join(", ")}`;
       details.appendChild(note);
     }
   }
   
   centerNodeSelect?.addEventListener("change", renderReceptiveField);
   layerSlider?.addEventListener("input", renderReceptiveField);
   
   renderReceptiveField();
   
   /* ---------------------------------------------------------
      04. GCN / GRAPHSAGE / GAT COMPARISON
      --------------------------------------------------------- */
   
   const architectures = {
     gcn: {
       title: "Graph Convolutional Network",
       description:
         "GCN combines a node's representation with those of its neighbors using degree-normalized aggregation. This allows information to be incorporated while accounting for differences in node degree.",
       formula:
         "H⁽ˡ⁺¹⁾ = σ(D̃⁻¹ᐟ² Ã D̃⁻¹ᐟ² H⁽ˡ⁾ W⁽ˡ⁾)",
       use:
         "Uses normalized neighborhood information to update node features. The normalization helps control the influence of nodes with different degrees.",
       weights: [
         ["Self", 50],
         ["Neighbor 1", 25],
         ["Neighbor 2", 25]
       ]
     },
     sage: {
       title: "GraphSAGE",
       description:
         "GraphSAGE samples a fixed-size set of neighbors and aggregates their feature representations. The sampled information is combined with the node's own representation to generate an updated embedding.",
       formula:
         "hᵥ⁽ˡ⁺¹⁾ = σ(W⁽ˡ⁾ · CONCAT(hᵥ⁽ˡ⁾, AGG({hᵤ⁽ˡ⁾})))",
       use:
         "Designed to generate embeddings for nodes that may not have been present during training. Neighbor sampling makes it useful for large graphs.",
       weights: [
         ["Self", 50],
         ["Sampled 1", 25],
         ["Sampled 2", 25]
       ]
     },
     gat: {
       title: "Graph Attention Network",
       description:
         "GAT computes attention coefficients to determine how much each neighbor should contribute to the target node's updated representation. Different neighbors can receive different attention weights.",
       formula:
         "hᵥ⁽ˡ⁺¹⁾ = σ(Σᵤ∈N(v) αᵥᵤ W hᵤ)",
       use:
         "Learns relative importance across neighboring nodes instead of assigning every neighbor the same contribution.",
       weights: [
         ["Self", 25],
         ["Neighbor 1", 60],
         ["Neighbor 2", 15]
       ]
     }
   };
   
   function renderArchitecture(key) {
     const architecture = architectures[key];
     if (!architecture) return;
   
     document.getElementById("architecture-title").textContent =
       architecture.title;
   
     document.getElementById("architecture-description").textContent =
       architecture.description;
   
     document.getElementById("architecture-formula").textContent =
       architecture.formula;
   
     document.getElementById("architecture-use").textContent =
       architecture.use;
   
     const bars = document.getElementById("weight-bars");
     bars.innerHTML = "";
   
     architecture.weights.forEach(([label, value]) => {
       const row = document.createElement("div");
       row.className = "weight-row";
   
       const name = document.createElement("span");
       name.textContent = label;
   
       const track = document.createElement("div");
       track.className = "weight-track";
   
       const fill = document.createElement("div");
       fill.className = "weight-fill";
       fill.style.width = `${value}%`;
   
       track.appendChild(fill);
   
       const percentage = document.createElement("strong");
       percentage.textContent = `${value}%`;
   
       row.append(name, track, percentage);
       bars.appendChild(row);
     });
   
     document.querySelectorAll(".architecture-tab").forEach(tab => {
       const active = tab.dataset.architecture === key;
       tab.classList.toggle("active", active);
       tab.setAttribute("aria-selected", String(active));
     });
   }
   
   document.querySelectorAll(".architecture-tab").forEach(tab => {
     tab.addEventListener("click", () => {
       renderArchitecture(tab.dataset.architecture);
     });
   });
   
   renderArchitecture("gcn");
   
   /* ---------------------------------------------------------
      ACCESSIBILITY: KEYBOARD-FRIENDLY SELECTS AND BUTTONS
      --------------------------------------------------------- */
   
   document.querySelectorAll("button, select, input").forEach(control => {
     control.addEventListener("keydown", event => {
       if (event.key === "Escape" && control.tagName === "SELECT") {
         control.blur();
       }
     });
   });
   
   /* =========================================================
   SECTION 02 — INTERACTIVE GRAPH REPRESENTATION
   ========================================================= */

(() => {
  const people = ["Alice", "Bob", "Charlie"];

  const features = {
    Alice: [24, 4],
    Bob: [22, 7],
    Charlie: [25, 3]
  };

  const connections = [
    ["Alice", "Bob"],
    ["Alice", "Charlie"],
    ["Bob", "Charlie"]
  ];

  const adjacency = {
    Alice: ["Bob", "Charlie"],
    Bob: ["Alice", "Charlie"],
    Charlie: ["Alice", "Bob"]
  };

  const matrixNode = document.getElementById("matrix-node");
  const nodeOrder = document.getElementById("node-order");

  const adjacencyContainer = document.getElementById("adjacency-matrix");
  const featureContainer = document.getElementById("feature-matrix");
  const degreeContainer = document.getElementById("degree-matrix");

  if (!matrixNode || !nodeOrder || !adjacencyContainer) return;

  function getOrder() {
    if (nodeOrder.value === "reverse") {
      return [...people].reverse();
    }

    if (nodeOrder.value === "degree") {
      return [...people].sort((a, b) =>
        adjacency[b].length - adjacency[a].length ||
        people.indexOf(a) - people.indexOf(b)
      );
    }

    return [...people];
  }

  function makeMatrixTable(headers, rows, selected, type) {
    let html = "<table><thead><tr><th></th>";

    headers.forEach(header => {
      html += `<th>${header}</th>`;
    });

    html += "</tr></thead><tbody>";

    rows.forEach(row => {
      html += `<tr><th>${row.label}</th>`;

      row.values.forEach((value, columnIndex) => {
        const column = headers[columnIndex];
        let classes = [];

        if (type === "adjacency") {
          if (row.label === selected && column === selected) {
            classes.push("matrix-diagonal");
          } else if (row.label === selected || column === selected) {
            classes.push("matrix-selected");
          }

          if (value === 1 && (row.label === selected || column === selected)) {
            classes.push("matrix-connected");
          }
        }

        if (type === "features" && row.label === selected) {
          classes.push("matrix-selected");
        }

        if (type === "degree" && row.label === selected) {
          classes.push("matrix-selected");
        }

        html += `<td class="${classes.join(" ")}">${value}</td>`;
      });

      html += "</tr>";
    });

    html += "</tbody></table>";
    return html;
  }

  function renderMatrices() {
    const order = getOrder();
    const selected = matrixNode.value;

    const adjacencyRows = order.map(person => ({
      label: person,
      values: order.map(other =>
        adjacency[person].includes(other) ? 1 : 0
      )
    }));

    const featureRows = order.map(person => ({
      label: person,
      values: features[person]
    }));

    const degreeRows = order.map(person => ({
      label: person,
      values: order.map(other =>
        person === other ? adjacency[person].length : 0
      )
    }));

    adjacencyContainer.innerHTML = makeMatrixTable(
      order,
      adjacencyRows,
      selected,
      "adjacency"
    );

    featureContainer.innerHTML = makeMatrixTable(
      ["Age", "Posts"],
      featureRows,
      selected,
      "features"
    );

    degreeContainer.innerHTML = makeMatrixTable(
      order,
      degreeRows,
      selected,
      "degree"
    );

    updateRepresentationGraph(selected);
  }

  function updateRepresentationGraph(selected) {
    const graph = document.querySelector(".representation-graph");
    if (!graph) return;

    graph.querySelectorAll(".representation-person").forEach(person => {
      const name = person.dataset.person;
      person.classList.remove("is-focused", "is-neighbor");

      if (name === selected) {
        person.classList.add("is-focused");
      } else if (adjacency[selected].includes(name)) {
        person.classList.add("is-neighbor");
      }
    });

    graph.querySelectorAll(".friendship-edge").forEach(edge => {
      edge.classList.remove("is-highlighted");
    });

    const positions = {
      Alice: [220, 75],
      Bob: [100, 225],
      Charlie: [340, 225]
    };

    graph.querySelectorAll(".friendship-edge").forEach(edge => {
      const x1 = Number(edge.getAttribute("x1"));
      const y1 = Number(edge.getAttribute("y1"));
      const x2 = Number(edge.getAttribute("x2"));
      const y2 = Number(edge.getAttribute("y2"));

      const selectedPosition = positions[selected];

      const touchesSelected =
        (x1 === selectedPosition[0] && y1 === selectedPosition[1]) ||
        (x2 === selectedPosition[0] && y2 === selectedPosition[1]);

      if (touchesSelected) {
        edge.classList.add("is-highlighted");
      }
    });
  }

  matrixNode.addEventListener("change", renderMatrices);
  nodeOrder.addEventListener("change", renderMatrices);

  // Also allow clicking a person directly in the network.
  document.querySelectorAll(".representation-person").forEach(person => {
    person.setAttribute("tabindex", "0");
    person.setAttribute("role", "button");

    const selectPerson = () => {
      matrixNode.value = person.dataset.person;
      renderMatrices();
    };

    person.addEventListener("click", selectPerson);

    person.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectPerson();
      }
    });
  });

  renderMatrices();
})();


/* =========================================================
   SECTION 06 — INTERACTIVE GRAPH LEARNING TASKS
   ========================================================= */
