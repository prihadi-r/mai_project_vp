/** @odoo-module **/

import { Component, useState } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { standardFieldProps } from "@web/views/fields/standard_field_props";

export class ExecChecklistField extends Component {
    static template = "exec_project_monitor.ChecklistField";
    static props = { ...standardFieldProps };

    setup() {
        this.orm = useService("orm");
        this.notification = useService("notification");
        this.state = useState({ expanded: {} });
    }

    get groups() {
        return this.props.record.data[this.props.name] || [];
    }

    isExpanded(group) {
        const value = this.state.expanded[group.stage_id];
        return value === undefined ? group.state === "active" : value;
    }

    toggleGroup(group) {
        this.state.expanded[group.stage_id] = !this.isExpanded(group);
    }

    async toggleItem(item, checked) {
        try {
            await this.orm.write(item.model, [item.id], { [item.field]: checked });
            await this.props.record.load();
        } catch (error) {
            this.notification.add(
                _t("Checklist tidak dapat diperbarui."),
                { type: "danger" }
            );
            throw error;
        }
    }
}

export const execChecklistField = {
    component: ExecChecklistField,
    displayName: _t("Executive Checklist"),
    supportedTypes: ["json"],
    isEmpty: (record, fieldName) => !record.data[fieldName]?.length,
};

registry.category("fields").add("exec_checklist", execChecklistField);
