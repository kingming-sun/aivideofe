const adminLogin = () =>
  cy.request('POST', 'http://localhost:8000/api/auth/login', {
    email: 'admin@example.com',
    password: 'admin123456',
  })

const createMerchantUser = (seed: number) =>
  adminLogin().then((res) => {
    const adminToken = res.body.access_token
    return cy
      .request({
        method: 'POST',
        url: 'http://localhost:8000/api/admin/merchants',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: { name: `m-c-${seed}` },
      })
      .then((m) => {
        const merchantId = m.body.id
        const email = `merchant-c-${seed}@test.com`
        return cy
          .request({
            method: 'POST',
            url: `http://localhost:8000/api/admin/merchants/${merchantId}/users`,
            headers: { Authorization: `Bearer ${adminToken}` },
            body: { email, password: 'merchant123456' },
          })
          .then(() =>
            cy
              .request('POST', 'http://localhost:8000/api/auth/login', {
                email,
                password: 'merchant123456',
              })
              .then((login) => login.body.access_token),
          )
      })
  })

const createPipeline = (token: string, seed: number) =>
  cy
    .request({
      method: 'POST',
      url: 'http://localhost:8000/api/pipelines',
      headers: { Authorization: `Bearer ${token}` },
      body: { name: `p-c-${seed}`, category: '宠物用品' },
    })
    .then((res) => res.body.id)

describe('功能C工作流', () => {
  beforeEach(() => {
    const seed = Date.now()
    createMerchantUser(seed).then((token) => {
      createPipeline(token, seed).then((pipelineId) => {
        cy.wrap({ token, pipelineId }).as('ctx')
      })
    })
  })

  const visitPage = () => {
    cy.get('@ctx').then(({ token, pipelineId }) => {
      cy.visit(`/app/pipelines/${pipelineId}`, {
        onBeforeLoad: (win) => win.localStorage.setItem('token', token),
      })
    })
    cy.get('[data-testid="function-function-c"]').click()
  }

  it('展示三栏布局', () => {
    visitPage()
    cy.get('[data-testid="form-name"]').should('exist')
    cy.contains('实时预览')
  })

  it('表单校验提示', () => {
    visitPage()
    cy.get('[data-testid="action-save"]').click()
    cy.contains('必填')
  })

  it('创建记录成功', () => {
    visitPage()
    cy.get('[data-testid="form-name"]').type('C-任务')
    cy.get('[data-testid="form-model"]').type('Model-C')
    cy.get('[data-testid="form-mode"]').click()
    cy.contains('Fast').click()
    cy.get('[data-testid="form-count"]').clear().type('2')
    cy.get('[data-testid="action-save"]').click()
    cy.contains('C-任务')
  })

  it('编辑记录成功', () => {
    visitPage()
    cy.get('[data-testid="form-name"]').type('C-编辑')
    cy.get('[data-testid="form-model"]').type('Model-C')
    cy.get('[data-testid="form-mode"]').click()
    cy.contains('Fast').click()
    cy.get('[data-testid="form-count"]').clear().type('1')
    cy.get('[data-testid="action-save"]').click()
    cy.contains('C-编辑')
    cy.get('tbody tr').first().click()
    cy.get('[data-testid="form-name"]').clear().type('C-编辑-2')
    cy.get('[data-testid="action-save"]').click()
    cy.contains('C-编辑-2')
  })

  it('删除记录成功', () => {
    visitPage()
    cy.get('[data-testid="form-name"]').type('C-删除')
    cy.get('[data-testid="form-model"]').type('Model-C')
    cy.get('[data-testid="form-mode"]').click()
    cy.contains('Fast').click()
    cy.get('[data-testid="form-count"]').clear().type('1')
    cy.get('[data-testid="action-save"]').click()
    cy.contains('C-删除')
    cy.get('tbody tr').first().click()
    cy.get('[data-testid="action-delete"]').click()
    cy.get('.ant-modal .ant-btn-primary').click()
    cy.contains('C-删除').should('not.exist')
  })

  it('复制记录成功', () => {
    visitPage()
    cy.get('[data-testid="form-name"]').type('C-复制')
    cy.get('[data-testid="form-model"]').type('Model-C')
    cy.get('[data-testid="form-mode"]').click()
    cy.contains('Fast').click()
    cy.get('[data-testid="form-count"]').clear().type('1')

    cy.get('[data-testid="action-save"]').click()
    cy.get('tbody tr').first().click()
    cy.get('[data-testid="action-copy"]').click()
    cy.contains('C-复制-副本')
  })

  it('导出记录无错误', () => {
    visitPage()
    cy.get('[data-testid="form-name"]').type('C-导出')
    cy.get('[data-testid="form-model"]').type('Model-C')
    cy.get('[data-testid="form-mode"]').click()
    cy.contains('Fast').click()
    cy.get('[data-testid="form-count"]').clear().type('1')
    cy.get('[data-testid="action-save"]').click()
    cy.window().then((win) => {
      cy.stub(win.URL, 'createObjectURL').as('createUrl')
    })
    cy.get('tbody tr').first().click()
    cy.get('[data-testid="action-export"]').click()
    cy.get('@createUrl').should('have.been.called')
  })

  it('分页器显示', () => {
    visitPage()
    cy.get('.ant-pagination').should('exist')
  })

  it('异常提示使用横幅', () => {
    cy.intercept('POST', '**/api/workflow/function-c', {
      statusCode: 500,
      body: { code: 500, msg: 'error', data: null },
    })
    visitPage()
    cy.get('[data-testid="form-name"]').type('C-异常')
    cy.get('[data-testid="form-model"]').type('Model-C')
    cy.get('[data-testid="form-mode"]').click()
    cy.contains('Fast').click()
    cy.get('[data-testid="form-count"]').clear().type('1')
    cy.get('[data-testid="action-save"]').click()
    cy.contains('操作失败')
  })

  it('未登录跳转登录页', () => {
    cy.visit('/app/pipelines/none')
    cy.url().should('include', '/auth')
  })
})
