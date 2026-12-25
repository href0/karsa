# Why Karsa exists

A developer should be able to inspect how a product will look and behave before committing to implementation. The original starting point was [UI UX Pro Max](REFERENCES.md). Karsa adds a review step where a person can compare components and screen states in a navigable workspace and revise the direction before development.

The target workflow starts with users, decisions and constraints. Explore visual directions and compare reusable components. Walk through a realistic screen flow. Reconcile business rules with the prototype and API examples. After review, give client, service and QA contributors the same versioned specification.

Raka POS is the first reference. The initial prototype predates the upstream adapter. Its key test is a shipped order with an outstanding balance. A visual system that cannot show those two facts together fails the task even when it looks polished. The [Lereng blueprint](../examples/lereng/README.md) shows the intended end result.

Success means that a new contributor can reproduce the decision, test a failure and identify their next assignment without a conversation transcript. See [product scope](PRD.md), [design philosophy](DESIGN_PHILOSOPHY.md) and [non-goals](NON_GOALS.md).
