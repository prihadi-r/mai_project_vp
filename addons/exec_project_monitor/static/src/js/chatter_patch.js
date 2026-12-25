/** @odoo-module **/

import { messageActionsRegistry } from "@mail/core/common/message_actions";

const originalDeleteAction = messageActionsRegistry.get("delete");

messageActionsRegistry.add(
    "delete",
    {
        ...originalDeleteAction,
        condition: (component) => {
            if (!originalDeleteAction.condition(component)) {
                return false;
            }
            const message = component.props.message;
            const model = message.thread?.model;
            if (!["crm.lead", "project.project"].includes(model)) {
                return true;
            }
            return Boolean(message.store?.self?.isAdmin);
        },
    },
    { force: true }
);
