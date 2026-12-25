# syntax=docker/dockerfile:1

# Executive Project Monitor VP — compiled Cython distribution for Odoo 18.
# The addons directory ships Cython .so files and a JSON manifest, with no
# Python application sources. The Odoo 18 manifest loader is patched so it
# can read __manifest__.json.
FROM odoo:18.0

ARG MAI_PROJECT_VP_VERSION=1.6.1

LABEL org.opencontainers.image.title="Executive Project Monitor VP" \
      org.opencontainers.image.description="Compiled Cython release of Executive Project Monitor for Odoo 18" \
      org.opencontainers.image.source="https://github.com/prihadi-r/mai_project_vp" \
      org.opencontainers.image.version="${MAI_PROJECT_VP_VERSION}" \
      org.opencontainers.image.licenses="LicenseRef-PayPerUse"

USER root
COPY LICENSE.md /opt/mai-project/LICENSE.md
COPY docs/PAY-PER-USE-CONTRACT.md /opt/mai-project/docs/PAY-PER-USE-CONTRACT.md
COPY odoo.conf /etc/odoo/odoo.conf
COPY addons /mnt/extra-addons
COPY docker/patch-odoo-manifest-loader.sh /usr/local/bin/mai-project-patch-manifest
RUN bash /usr/local/bin/mai-project-patch-manifest \
    && rm -f /usr/local/bin/mai-project-patch-manifest \
    && chown -R odoo:odoo /mnt/extra-addons
USER odoo

EXPOSE 8069
