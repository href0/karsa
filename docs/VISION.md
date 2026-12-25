# Why Karsa exists

A developer should be able to inspect how a product will look and behave before committing to implementation. The original starting point was [UI UX Pro Max](REFERENCES.md). Karsa adds a review step where a person can compare components and screen states in a navigable workspace and revise the direction before development.

The target workflow starts with users, decisions and constraints. Explore visual directions and compare reusable components. Walk through a realistic screen flow. Reconcile business rules with the prototype and API examples. After review, give client, service and QA contributors the same versioned specification.

Karsa takes its philosophy from the world of Dota 2. Each agent role grows out of one hero's story, which gives the role a point of view that people can remember and question. Oracle never presents an open decision as a promise. Invoker keeps a few approved pieces and combines them. The story sets the point of view. The [role limits](SPECIALISTS.md) and the functional skills set the work, and the product owner still decides. Trials so far show no visible gain from the two roles, and they are kept because they are the concept. See ADR-009 in the [decision log](DECISIONS.md). Karsa claims no affiliation with Valve.

Raka POS is the first reference. The initial prototype predates the upstream adapter. Its key test is a shipped order with an outstanding balance. A visual system that cannot show those two facts together fails the task even when it looks polished. The [Lereng blueprint](../examples/lereng/README.md) shows the intended end result.

Success means that a new contributor can reproduce the decision, test a failure and identify their next assignment without a conversation transcript. See [product scope](PRD.md), [design philosophy](DESIGN_PHILOSOPHY.md) and [non-goals](NON_GOALS.md).
