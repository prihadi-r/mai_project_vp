/** @odoo-module **/

import { Component, onWillStart, useState } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";

export class ExecReportAction extends Component {
    static template = "exec_project_monitor.Report";
    static props = ["*"];

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.state = useState({ data: null, loading: true, error: null });
        onWillStart(() => this.load());
    }

    async load(period = false) {
        this.state.loading = true;
        this.state.error = null;
        try {
            const data = await this.orm.call("exec.dashboard", "get_report_data", [period]);
            this.state.data = data;
        } catch (error) {
            this.state.error = error.message || _t("Laporan tidak dapat dimuat.");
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

    openLeadStageReport() {
        this.action.doAction("exec_project_monitor.action_exec_lead_report_stage");
    }

    openProjectStageReport() {
        this.action.doAction("exec_project_monitor.action_exec_project_report_stage");
    }

    openHealthReport() {
        this.action.doAction("exec_project_monitor.action_exec_project_report");
    }
}

registry.category("actions").add("exec_project_monitor.report", ExecReportAction);
