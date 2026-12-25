/** @odoo-module **/

import { Component, onWillStart, useState } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";
import { download } from "@web/core/network/download";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";

export class ExecDashboardAction extends Component {
    static template = "exec_project_monitor.Dashboard";
    static props = ["*"];

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.notification = useService("notification");
        this.state = useState({ data: null, loading: true, error: null });
        onWillStart(() => this.load());
    }

    async load(period = false) {
        this.state.loading = true;
        this.state.error = null;
        try {
            const data = await this.orm.call("exec.dashboard", "get_dashboard_data", [period]);
            this.state.data = data;
        } catch (error) {
            this.state.error = error.message || _t("Dashboard tidak dapat dimuat.");
        } finally {
            this.state.loading = false;
        }
    }

    async changePeriod(period) {
        await this.load(period);
    }

    formatNumber(value, digits = 0) {
        return new Intl.NumberFormat("id-ID", { maximumFractionDigits: digits }).format(value || 0);
    }

    formatMoney(value) {
        const amount = value || 0;
        if (Math.abs(amount) >= 1e9) {
            return `Rp ${this.formatNumber(amount / 1e9, 1)} M`;
        }
        if (Math.abs(amount) >= 1e6) {
            return `Rp ${this.formatNumber(amount / 1e6, 1)} jt`;
        }
        return `Rp ${this.formatNumber(amount)}`;
    }

    formatPct(value) {
        return this.formatNumber(value || 0, 1);
    }

    healthWidth(health) {
        const total = (this.state.data?.health || []).reduce((acc, row) => acc + row.count, 0);
        return total ? `${(health.count / total) * 100}%` : "0%";
    }

    openProject(project) {
        this.action.doAction({
            type: "ir.actions.act_window",
            name: project.name,
            res_model: "project.project",
            res_id: project.id,
            views: [[this.state.data?.project_form_view_id || false, "form"]],
            view_mode: "form",
            target: "current",
        });
    }

    openProjects() {
        this.action.doAction("exec_project_monitor.action_exec_project_project");
    }

    openLeads() {
        this.action.doAction("exec_project_monitor.action_exec_crm_lead");
    }

    async openStage(stageId) {
        try {
            const action = await this.orm.call("exec.dashboard", "get_stage_action", [
                stageId,
                this.state.data?.period || "all",
            ]);
            if (action && Object.keys(action).length) {
                await this.action.doAction(action);
            }
        } catch (error) {
            this.notification.add(
                error.message || _t("Daftar peluang tahap tidak dapat dimuat."),
                { type: "danger" }
            );
        }
    }

    async openKpi(kpi) {
        try {
            const action = await this.orm.call("exec.dashboard", "get_kpi_action", [
                kpi,
                this.state.data?.period || "all",
            ]);
            if (action && Object.keys(action).length) {
                await this.action.doAction(action);
            }
        } catch (error) {
            this.notification.add(
                error.message || _t("Detail KPI tidak dapat dimuat."),
                { type: "danger" }
            );
        }
    }

    async exportXlsx() {
        await download({
            url: "/exec_project_monitor/export/xlsx",
            data: { period: this.state.data?.period || "all" },
        });
    }

    get onTrackCount() {
        return (this.state.data?.health || [])
            .filter((row) => row.level === 0)
            .reduce((acc, row) => acc + row.count, 0);
    }

    get atRiskCount() {
        return (this.state.data?.health || [])
            .filter((row) => row.level === 1)
            .reduce((acc, row) => acc + row.count, 0);
    }

    get offTrackCount() {
        return (this.state.data?.health || [])
            .filter((row) => row.level === 2)
            .reduce((acc, row) => acc + row.count, 0);
    }

    get topRisk() {
        return this.state.data?.projects?.[0] || null;
    }
}

registry.category("actions").add("exec_project_monitor.dashboard", ExecDashboardAction);
